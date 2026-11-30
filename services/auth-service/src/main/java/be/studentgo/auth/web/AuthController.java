package be.studentgo.auth.web;

import be.studentgo.auth.dto.AuthDtos.AdminLoginRequest;
import be.studentgo.auth.dto.AuthDtos.AdminLoginResponse;
import be.studentgo.auth.dto.AuthDtos.AdminMeResponse;
import be.studentgo.auth.dto.AuthDtos.AdminSummary;
import be.studentgo.auth.dto.AuthDtos.AuthSuccessResponse;
import be.studentgo.auth.dto.AuthDtos.EmailLoginRequest;
import be.studentgo.auth.dto.AuthDtos.EnterpriseRegisterRequest;
import be.studentgo.auth.dto.AuthDtos.HealthResponse;
import be.studentgo.auth.dto.AuthDtos.StudentRegisterRequest;
import be.studentgo.auth.service.AdminSessionService;
import be.studentgo.auth.service.AuthDomainService;
import jakarta.validation.Valid;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthDomainService authService;
    private final AdminSessionService adminSessionService;
    private final DataSource dataSource;

    public AuthController(
        AuthDomainService authService,
        AdminSessionService adminSessionService,
        DataSource dataSource
    ) {
        this.authService = authService;
        this.adminSessionService = adminSessionService;
        this.dataSource = dataSource;
    }

    @GetMapping("/health")
    public HealthResponse health() throws Exception {
        try (var conn = dataSource.getConnection(); var stmt = conn.createStatement()) {
            stmt.execute("SELECT 1");
        }
        return new HealthResponse("ok", "studentgo-auth-service", "connected");
    }

    @PostMapping("/students/register")
    public ResponseEntity<AuthSuccessResponse> registerStudent(@Valid @RequestBody StudentRegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(new AuthSuccessResponse(true, authService.registerStudent(req)));
    }

    @PostMapping("/students/login")
    public AuthSuccessResponse loginStudent(@Valid @RequestBody EmailLoginRequest req) {
        return new AuthSuccessResponse(true, authService.loginStudent(req));
    }

    @PostMapping("/enterprises/register")
    public ResponseEntity<AuthSuccessResponse> registerEnterprise(@Valid @RequestBody EnterpriseRegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(new AuthSuccessResponse(true, authService.registerEnterprise(req)));
    }

    @PostMapping("/enterprises/login")
    public AuthSuccessResponse loginEnterprise(@Valid @RequestBody EmailLoginRequest req) {
        return new AuthSuccessResponse(true, authService.loginEnterprise(req));
    }

    @PostMapping("/admin/login")
    public AdminLoginResponse adminLogin(@Valid @RequestBody AdminLoginRequest req) {
        return adminSessionService.login(req.username(), req.password());
    }

    @PostMapping("/admin/logout")
    public Map<String, Boolean> adminLogout(
        @RequestHeader(value = "Authorization", required = false) String authorization
    ) {
        adminSessionService.logout(authorization);
        return Map.of("success", true);
    }

    @GetMapping("/admin/me")
    public AdminMeResponse adminMe(
        @RequestHeader(value = "Authorization", required = false) String authorization
    ) {
        return new AdminMeResponse(adminSessionService.requireValidAdmin(authorization));
    }

    /**
     * Inter-service verification endpoint called over HTTP by `jobs-service`.
     * Enables the two backend microservices to run on completely separate machines.
     */
    @GetMapping("/admin/verify")
    public AdminSummary verifyAdminToken(
        @RequestHeader(value = "Authorization", required = false) String authorization
    ) {
        return adminSessionService.requireValidAdmin(authorization);
    }
}
