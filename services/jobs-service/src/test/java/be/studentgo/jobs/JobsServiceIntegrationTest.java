package be.studentgo.jobs;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import be.studentgo.jobs.config.AuthServiceClient;
import be.studentgo.jobs.dto.JobsDtos.AdminIdentity;
import be.studentgo.jobs.service.ApiException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class JobsServiceIntegrationTest {

    private static final String VALID_JOB = """
        {"title":"Student Waiter","employer":"Café Test","city":"Brussels","sector":"Horeca",
         "contractType":"Dimona 650h","wage":14.5,"description":"Service en salle le weekend",
         "requirements":["Dimona disponible"]}
        """;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    // The auth-service is a separate microservice: its HTTP client is mocked here.
    @MockitoBean
    private AuthServiceClient authClient;

    @Test
    void healthAndSecurityHeaders() throws Exception {
        mockMvc.perform(get("/api/jobs/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.database").value("connected"))
            .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    }

    @Test
    void publicListContainsSeededApprovedJobs() throws Exception {
        mockMvc.perform(get("/api/jobs"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()", greaterThanOrEqualTo(8)))
            .andExpect(jsonPath("$[0].status").value("approved"));
    }

    @Test
    void enterpriseSubmissionIsPendingAndHiddenFromPublicList() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/jobs/submit")
                .contentType(MediaType.APPLICATION_JSON)
                .content(VALID_JOB))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("pending_moderation"))
            .andExpect(jsonPath("$.verified").value(false))
            .andReturn();

        String id = objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(get("/api/jobs"))
            .andExpect(status().isOk())
            .andExpect(result -> {
                String body = result.getResponse().getContentAsString();
                org.junit.jupiter.api.Assertions.assertFalse(body.contains(id));
            });
    }

    @Test
    void submissionRejectsWageBelowBelgianMinimum() throws Exception {
        mockMvc.perform(post("/api/jobs/submit")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"title":"Underpaid","employer":"X","city":"Brussels","sector":"Horeca","wage":7.5,"description":"Too low wage"}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", containsString("10,00")));
    }

    @Test
    void submissionRejectsUnknownSectorAndMalformedJson() throws Exception {
        mockMvc.perform(post("/api/jobs/submit")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"title":"Bad Sector","employer":"X","city":"Brussels","sector":"Nope","wage":14,"description":"Valid desc"}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", containsString("Secteur")));

        mockMvc.perform(post("/api/jobs/submit")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{broken"))
            .andExpect(status().isBadRequest());
    }

    @Test
    void scamKeywordsAreScoredServerSide() throws Exception {
        mockMvc.perform(post("/api/jobs/submit")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"title":"Fast Cash","employer":"X","city":"Brussels","sector":"Tech","wage":15,"description":"Contact telegram for crypto"}
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.scamScore").value(90));
    }

    @Test
    void applyRequiresExistingJobAndValidEmail() throws Exception {
        mockMvc.perform(post("/api/jobs/job-does-not-exist/apply")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Test Student","email":"student@ulb.be"}
                    """))
            .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/jobs/job-101/apply")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Test Student","email":"not-an-email"}
                    """))
            .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/jobs/job-101/apply")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Test Student","email":"student@ulb.be","cvFilename":"cv.pdf"}
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void alertSubscriptionIsPersisted() throws Exception {
        mockMvc.perform(post("/api/jobs/alerts")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"alerts@student.be","filters":{"city":"Brussels"}}
                    """))
            .andExpect(status().isCreated());

        mockMvc.perform(post("/api/jobs/alerts")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"invalid"}
                    """))
            .andExpect(status().isBadRequest());
    }

    @Test
    void adminEndpointsRejectMissingOrInvalidToken() throws Exception {
        doThrow(new ApiException(HttpStatus.UNAUTHORIZED, "Authentification administrateur requise."))
            .when(authClient).requireValidAdmin(null);
        when(authClient.requireValidAdmin("Bearer bad"))
            .thenThrow(new ApiException(HttpStatus.UNAUTHORIZED, "Session administrateur invalide ou expirée."));

        mockMvc.perform(get("/api/jobs/admin/all")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/jobs/admin/applications").header("Authorization", "Bearer bad"))
            .andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/jobs/admin/job-101").header("Authorization", "Bearer bad"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void adminCanModerateApproveEditAndDeleteJobs() throws Exception {
        when(authClient.requireValidAdmin(any())).thenReturn(new AdminIdentity("admin", "Admin"));
        String auth = "Bearer " + "a".repeat(64);

        MvcResult res = mockMvc.perform(post("/api/jobs/submit")
                .contentType(MediaType.APPLICATION_JSON)
                .content(VALID_JOB))
            .andExpect(status().isCreated())
            .andReturn();
        String id = objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asText();

        // Pending job visible to admin only
        mockMvc.perform(get("/api/jobs/admin/all").header("Authorization", auth))
            .andExpect(status().isOk())
            .andExpect(result -> org.junit.jupiter.api.Assertions.assertTrue(
                result.getResponse().getContentAsString().contains(id)));

        // Approve + edit commute/bilingual (previously ignored by the legacy PHP API)
        mockMvc.perform(put("/api/jobs/admin/" + id)
                .header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"title":"Student Waiter","employer":"Café Test","city":"Brussels","sector":"Horeca",
                     "wage":15.0,"commuteMinutes":22,"bilingual":true,"description":"Service en salle",
                     "verified":true,"status":"approved"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("approved"))
            .andExpect(jsonPath("$.commuteMinutes").value(22))
            .andExpect(jsonPath("$.bilingual").value(true));

        mockMvc.perform(delete("/api/jobs/admin/" + id).header("Authorization", auth))
            .andExpect(status().isOk());
        mockMvc.perform(delete("/api/jobs/admin/" + id).header("Authorization", auth))
            .andExpect(status().isNotFound());
    }

    @Test
    void contactMessageAndAlertAdminLifecycleWorks() throws Exception {
        // Validation rejects invalid email and short message
        mockMvc.perform(post("/api/jobs/contact")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Marie","email":"bad-email","message":"Hello there!"}
                    """))
            .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/jobs/contact")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Marie","email":"marie@student.be","message":"Hi"}
                    """))
            .andExpect(status().isBadRequest());

        // Valid contact message is persisted in SQL
        MvcResult msgRes = mockMvc.perform(post("/api/jobs/contact")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Marie Janssens","email":"marie@student.be","message":"Question sur le contingent Dimona 650h."}
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.success").value(true))
            .andReturn();
        String msgId = objectMapper.readTree(msgRes.getResponse().getContentAsString()).get("id").asText();

        // Valid alert is persisted in SQL
        MvcResult alertRes = mockMvc.perform(post("/api/jobs/alerts")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"alert-admin-test@student.be","filters":{"city":"Namur"}}
                    """))
            .andExpect(status().isCreated())
            .andReturn();
        String alertId = objectMapper.readTree(alertRes.getResponse().getContentAsString()).get("id").asText();

        // Unauthenticated admin reads rejected with 401
        doThrow(new ApiException(HttpStatus.UNAUTHORIZED, "Authentification administrateur requise."))
            .when(authClient).requireValidAdmin(null);
        mockMvc.perform(get("/api/jobs/admin/contacts")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/jobs/admin/alerts")).andExpect(status().isUnauthorized());

        // Authenticated admin lists and deletes contact message and alert
        String auth = "Bearer " + "b".repeat(64);
        when(authClient.requireValidAdmin(auth)).thenReturn(new AdminIdentity("admin", "Admin"));

        mockMvc.perform(get("/api/jobs/admin/contacts").header("Authorization", auth))
            .andExpect(status().isOk())
            .andExpect(result -> org.junit.jupiter.api.Assertions.assertTrue(
                result.getResponse().getContentAsString().contains(msgId)));

        mockMvc.perform(delete("/api/jobs/admin/contacts/" + msgId).header("Authorization", auth))
            .andExpect(status().isOk());
        mockMvc.perform(delete("/api/jobs/admin/contacts/" + msgId).header("Authorization", auth))
            .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/jobs/admin/alerts").header("Authorization", auth))
            .andExpect(status().isOk())
            .andExpect(result -> org.junit.jupiter.api.Assertions.assertTrue(
                result.getResponse().getContentAsString().contains(alertId)));

        mockMvc.perform(delete("/api/jobs/admin/alerts/" + alertId).header("Authorization", auth))
            .andExpect(status().isOk());
        mockMvc.perform(delete("/api/jobs/admin/alerts/" + alertId).header("Authorization", auth))
            .andExpect(status().isNotFound());
    }
}
