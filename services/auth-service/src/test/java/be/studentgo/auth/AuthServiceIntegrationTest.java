package be.studentgo.auth;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class AuthServiceIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void healthEndpointReturnsConnectedAndSecurityHeaders() throws Exception {
        mockMvc.perform(get("/api/auth/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ok"))
            .andExpect(jsonPath("$.database").value("connected"))
            .andExpect(header().string("X-Content-Type-Options", "nosniff"))
            .andExpect(header().string("X-Frame-Options", "DENY"));
    }

    @Test
    void studentRegistrationLoginAndIsolationWorks() throws Exception {
        String registerPayload = """
            {"name":"Alice Martin","email":"alice@student.ulb.be","password":"secret123","university":"ULB Solbosch"}
            """;

        mockMvc.perform(post("/api/auth/students/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registerPayload))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.user.role").value("student"))
            .andExpect(jsonPath("$.user.email").value("alice@student.ulb.be"));

        // Duplicate email rejected with 409
        mockMvc.perform(post("/api/auth/students/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registerPayload))
            .andExpect(status().isConflict());

        // Student login succeeds
        mockMvc.perform(post("/api/auth/students/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"alice@student.ulb.be","password":"secret123"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.name").value("Alice Martin"));

        // Student cannot log in as enterprise (strict table separation)
        mockMvc.perform(post("/api/auth/enterprises/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"alice@student.ulb.be","password":"secret123"}
                    """))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void enterpriseRejectsInvalidBelgianVatAtBoundary() throws Exception {
        mockMvc.perform(post("/api/auth/enterprises/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"companyName":"Bad VAT Co","email":"badvat@corp.be","password":"secret123","vatNumber":"123","sector":"Tech"}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", containsString("TVA/BCE")));
    }

    @Test
    void adminLifecycleProfilesPasswordResetAndAccountDeletion() throws Exception {
        // Unauthenticated requests blocked with 401
        mockMvc.perform(get("/api/auth/admin/students")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/auth/admin/enterprises")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/auth/admin/verify")).andExpect(status().isUnauthorized());

        // Register an enterprise to manage
        MvcResult entRes = mockMvc.perform(post("/api/auth/enterprises/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"companyName":"Odoo Test SA","email":"hr@odootest.be","password":"oldpass","vatNumber":"BE 0477.472.701","sector":"Tech"}
                    """))
            .andExpect(status().isCreated())
            .andReturn();
        long entId = objectMapper.readTree(entRes.getResponse().getContentAsString()).get("user").get("id").asLong();

        // Admin login using bootstrapped test admin
        MvcResult loginRes = mockMvc.perform(post("/api/auth/admin/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"username":"testadmin","password":"testpassword"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true))
            .andReturn();

        JsonNode loginJson = objectMapper.readTree(loginRes.getResponse().getContentAsString());
        String token = loginJson.get("token").asText();

        // Inter-service token verification succeeds
        mockMvc.perform(get("/api/auth/admin/verify").header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.username").value("testadmin"));

        // Enterprise list never exposes passwordHash
        mockMvc.perform(get("/api/auth/admin/enterprises").header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].passwordStatus").value("bcrypt_protected"))
            .andExpect(result -> {
                String body = result.getResponse().getContentAsString();
                org.hamcrest.MatcherAssert.assertThat(body, not(containsString("passwordHash")));
                org.hamcrest.MatcherAssert.assertThat(body, not(containsString("$2a$")));
            });

        // Admin resets enterprise password -> login works with new password
        mockMvc.perform(post("/api/auth/admin/reset-password")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"accountType\":\"enterprise\",\"id\":" + entId + ",\"newPassword\":\"newpass99\"}"))
            .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/enterprises/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"hr@odootest.be","password":"newpass99"}
                    """))
            .andExpect(status().isOk());

        // Admin deletes enterprise account
        mockMvc.perform(delete("/api/auth/admin/accounts/enterprise/" + entId)
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk());

        // Admin logout revokes session
        mockMvc.perform(post("/api/auth/admin/logout").header("Authorization", "Bearer " + token))
            .andExpect(status().isOk());
        mockMvc.perform(get("/api/auth/admin/verify").header("Authorization", "Bearer " + token))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void loginEndpointsEnforcePerIpRateLimit() throws Exception {
        String attackerIpHeader = "198.51.100.77, 172.18.0.2";
        String badCredentials = """
            {"username":"testadmin","password":"wrong-password"}
            """;

        for (int attempt = 1; attempt <= 10; attempt++) {
            mockMvc.perform(post("/api/auth/admin/login")
                    .header("X-Forwarded-For", attackerIpHeader)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(badCredentials))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("X-RateLimit-Limit", "10"))
                .andExpect(header().string("X-RateLimit-Remaining", String.valueOf(10 - attempt)));
        }

        // 11th attempt from same IP is rejected with 429 Too Many Requests + Retry-After
        mockMvc.perform(post("/api/auth/admin/login")
                .header("X-Forwarded-For", attackerIpHeader)
                .contentType(MediaType.APPLICATION_JSON)
                .content(badCredentials))
            .andExpect(status().isTooManyRequests())
            .andExpect(header().exists("Retry-After"))
            .andExpect(header().string("X-RateLimit-Limit", "10"))
            .andExpect(header().string("X-RateLimit-Remaining", "0"))
            .andExpect(header().string("X-Content-Type-Options", "nosniff"))
            .andExpect(jsonPath("$.error", containsString("Trop de tentatives")));

        // Rate limit applies across all login routes for that IP
        mockMvc.perform(post("/api/auth/students/login")
                .header("X-Forwarded-For", attackerIpHeader)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"nobody@student.ulb.be","password":"wrong"}
                    """))
            .andExpect(status().isTooManyRequests())
            .andExpect(header().exists("Retry-After"));

        // Non-login endpoints remain accessible from the same IP
        mockMvc.perform(get("/api/auth/health")
                .header("X-Forwarded-For", attackerIpHeader))
            .andExpect(status().isOk());

        // Another client IP is unaffected
        mockMvc.perform(post("/api/auth/admin/login")
                .header("X-Forwarded-For", "198.51.100.78")
                .contentType(MediaType.APPLICATION_JSON)
                .content(badCredentials))
            .andExpect(status().isUnauthorized())
            .andExpect(header().string("X-RateLimit-Remaining", "9"));
    }

    @Test
    void studentAccountSettingsCvPasswordAndSelfDeletionWorks() throws Exception {
        // Unauthenticated settings requests rejected with 401
        mockMvc.perform(get("/api/auth/account/me")).andExpect(status().isUnauthorized());

        // Register student -> receives Bearer session token
        MvcResult regRes = mockMvc.perform(post("/api/auth/students/register")
                .header("X-Forwarded-For", "198.51.100.90")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Lucas Peeters","email":"lucas.settings@student.uclouvain.be","password":"initpass","university":"UCLouvain (Louvain-la-Neuve)"}
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andReturn();

        String token = objectMapper.readTree(regRes.getResponse().getContentAsString()).get("token").asText();

        // Update profile + save default CV PDF filename + Dimona hours
        mockMvc.perform(put("/api/auth/account/profile")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Lucas P.","university":"UNamur / EAFC Namur-Cadets (Namur)","dimonaHoursLogged":95,"cvFilename":"CV_Lucas_2027.pdf"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.name").value("Lucas P."))
            .andExpect(jsonPath("$.user.dimonaHoursLogged").value(95))
            .andExpect(jsonPath("$.user.cvFilename").value("CV_Lucas_2027.pdf"));

        // Verify persisted on /account/me
        mockMvc.perform(get("/api/auth/account/me").header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.cvFilename").value("CV_Lucas_2027.pdf"));

        // Change password rejects wrong current password, accepts valid current password
        mockMvc.perform(post("/api/auth/account/change-password")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"currentPassword":"wrong","newPassword":"updatedpass"}
                    """))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/account/change-password")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"currentPassword":"initpass","newPassword":"updatedpass"}
                    """))
            .andExpect(status().isOk());

        // Login succeeds with new password
        mockMvc.perform(post("/api/auth/students/login")
                .header("X-Forwarded-For", "198.51.100.90")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"lucas.settings@student.uclouvain.be","password":"updatedpass"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.cvFilename").value("CV_Lucas_2027.pdf"));

        // Self-delete rejects wrong password, succeeds with new password, revokes token
        mockMvc.perform(delete("/api/auth/account")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"currentPassword":"wrong"}
                    """))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(delete("/api/auth/account")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"currentPassword":"updatedpass"}
                    """))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/auth/account/me").header("Authorization", "Bearer " + token))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void studentBirthDateValidationAndEnterpriseProfileDetailsWork() throws Exception {
        // Underage student (< 15 years old) rejected with 400
        mockMvc.perform(post("/api/auth/students/register")
                .header("X-Forwarded-For", "198.51.100.91")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Young Kid","email":"kid@student.ulb.be","password":"secret123","university":"ULB Solbosch","birthDate":"2020-05-10"}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", containsString("15 ans")));

        // Valid student birthDate persists on register & profile update
        MvcResult stuRes = mockMvc.perform(post("/api/auth/students/register")
                .header("X-Forwarded-For", "198.51.100.91")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Emma Dubois","email":"emma.bday@student.unamur.be","password":"secret123","university":"UNamur","birthDate":"2004-06-15"}
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.user.birthDate").value("2004-06-15"))
            .andReturn();
        String stuToken = objectMapper.readTree(stuRes.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(put("/api/auth/account/profile")
                .header("Authorization", "Bearer " + stuToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"birthDate":"2003-09-20"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.birthDate").value("2003-09-20"));

        // Enterprise registers with contactName, phone, city, website and updates them
        MvcResult entRes = mockMvc.perform(post("/api/auth/enterprises/register")
                .header("X-Forwarded-For", "198.51.100.92")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"companyName":"Brasserie Royale SA","email":"rh@brasserieroyale.be","password":"secret123","vatNumber":"BE 0842.193.582","sector":"Horeca","contactName":"Sophie Laurent","phone":"+32 2 555 01 99","city":"Brussels","website":"https://brasserieroyale.be"}
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.user.contactName").value("Sophie Laurent"))
            .andExpect(jsonPath("$.user.phone").value("+32 2 555 01 99"))
            .andExpect(jsonPath("$.user.city").value("Brussels"))
            .andExpect(jsonPath("$.user.website").value("https://brasserieroyale.be"))
            .andReturn();
        String entToken = objectMapper.readTree(entRes.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(put("/api/auth/account/profile")
                .header("Authorization", "Bearer " + entToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"contactName":"Marc Vermeulen","phone":"+32 81 12 34 56","city":"Namur","website":"https://royale-namur.be"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.contactName").value("Marc Vermeulen"))
            .andExpect(jsonPath("$.user.phone").value("+32 81 12 34 56"))
            .andExpect(jsonPath("$.user.city").value("Namur"))
            .andExpect(jsonPath("$.user.website").value("https://royale-namur.be"));
    }
}
