package be.studentgo.jobs.web;

import be.studentgo.jobs.config.AuthServiceClient;
import be.studentgo.jobs.dto.JobsDtos.AlertSubscribeRequest;
import be.studentgo.jobs.dto.JobsDtos.ApplicationAdminView;
import be.studentgo.jobs.dto.JobsDtos.ApplyJobRequest;
import be.studentgo.jobs.dto.JobsDtos.HealthResponse;
import be.studentgo.jobs.dto.JobsDtos.JobResponse;
import be.studentgo.jobs.dto.JobsDtos.JobSubmitRequest;
import be.studentgo.jobs.service.ApplicationAndAlertService;
import be.studentgo.jobs.service.JobDomainService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/jobs")
public class JobsController {

    private final JobDomainService jobService;
    private final ApplicationAndAlertService applicationService;
    private final AuthServiceClient authClient;
    private final DataSource dataSource;

    public JobsController(
        JobDomainService jobService,
        ApplicationAndAlertService applicationService,
        AuthServiceClient authClient,
        DataSource dataSource
    ) {
        this.jobService = jobService;
        this.applicationService = applicationService;
        this.authClient = authClient;
        this.dataSource = dataSource;
    }

    @GetMapping("/health")
    public HealthResponse health() throws Exception {
        try (var conn = dataSource.getConnection(); var stmt = conn.createStatement()) {
            stmt.execute("SELECT 1");
        }
        return new HealthResponse("ok", "studentgo-jobs-service", "connected");
    }

    // ---------- Public ----------
    @GetMapping
    public List<JobResponse> listApproved() {
        return jobService.listApprovedJobs();
    }

    @PostMapping("/submit")
    public ResponseEntity<JobResponse> submitEnterpriseJob(@Valid @RequestBody JobSubmitRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(jobService.submitEnterpriseJob(req));
    }

    @PostMapping("/{jobId}/apply")
    public ResponseEntity<Map<String, Object>> apply(
        @PathVariable String jobId,
        @Valid @RequestBody ApplyJobRequest req
    ) {
        String id = applicationService.applyToJob(jobId, req);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("success", true, "id", id));
    }

    @PostMapping("/alerts")
    public ResponseEntity<Map<String, Object>> subscribeAlert(@Valid @RequestBody AlertSubscribeRequest req) {
        String id = applicationService.subscribeAlert(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("success", true, "id", id));
    }

    // ---------- Admin (token verified over HTTP against auth-service) ----------
    @GetMapping("/admin/all")
    public List<JobResponse> listAll(@RequestHeader(value = "Authorization", required = false) String authorization) {
        authClient.requireValidAdmin(authorization);
        return jobService.listAllJobsForAdmin();
    }

    @GetMapping("/admin/applications")
    public List<ApplicationAdminView> listApplications(
        @RequestHeader(value = "Authorization", required = false) String authorization
    ) {
        authClient.requireValidAdmin(authorization);
        return applicationService.listApplicationsForAdmin();
    }

    @PostMapping("/admin")
    public ResponseEntity<JobResponse> adminCreate(
        @RequestHeader(value = "Authorization", required = false) String authorization,
        @Valid @RequestBody JobSubmitRequest req
    ) {
        authClient.requireValidAdmin(authorization);
        return ResponseEntity.status(HttpStatus.CREATED).body(jobService.adminCreateJob(req));
    }

    @PutMapping("/admin/{id}")
    public JobResponse adminUpdate(
        @RequestHeader(value = "Authorization", required = false) String authorization,
        @PathVariable String id,
        @Valid @RequestBody JobSubmitRequest req
    ) {
        authClient.requireValidAdmin(authorization);
        return jobService.adminUpdateJob(id, req);
    }

    @DeleteMapping("/admin/{id}")
    public Map<String, Object> adminDelete(
        @RequestHeader(value = "Authorization", required = false) String authorization,
        @PathVariable String id
    ) {
        authClient.requireValidAdmin(authorization);
        jobService.adminDeleteJob(id);
        return Map.of("success", true, "deleted", id);
    }
}
