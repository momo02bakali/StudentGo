package be.studentgo.auth.web;

import be.studentgo.auth.domain.UserSessionEntity;
import be.studentgo.auth.dto.AuthDtos.AdminLoginRequest;
import be.studentgo.auth.dto.AuthDtos.AdminLoginResponse;
import be.studentgo.auth.dto.AuthDtos.AdminMeResponse;
import be.studentgo.auth.dto.AuthDtos.AdminSummary;
import be.studentgo.auth.dto.AuthDtos.AuthSuccessResponse;
import be.studentgo.auth.dto.AuthDtos.ChangePasswordRequest;
import be.studentgo.auth.dto.AuthDtos.DeleteOwnAccountRequest;
import be.studentgo.auth.dto.AuthDtos.EmailLoginRequest;
import be.studentgo.auth.dto.AuthDtos.EnterpriseRegisterRequest;
import be.studentgo.auth.dto.AuthDtos.HealthResponse;
import be.studentgo.auth.dto.AuthDtos.StudentRegisterRequest;
import be.studentgo.auth.dto.AuthDtos.UpdateAccountProfileRequest;
import be.studentgo.auth.dto.AuthDtos.UserProfileResponse;
import be.studentgo.auth.service.AdminSessionService;
import be.studentgo.auth.service.AuthDomainService;
import be.studentgo.auth.service.UserSessionService;
import jakarta.validation.Valid;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for authentication, self-service account settings, and admin sessions.
 * Keeps student, enterprise, and admin authentication flows strictly separated while
 * exposing `/api/auth/admin/verify` for inter-service calls from `jobs-service`.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthDomainService authService;
    private final AdminSessionService adminSessionService;
    private final UserSessionService userSessionService;
    private final DataSource dataSource;

    public AuthController(
        AuthDomainService authService,
        AdminSessionService adminSessionService,
        UserSessionService userSessionService,
        DataSource dataSource
    ) {
        this.authService = authService;
        this.adminSessionService = adminSessionService;
        this.userSessionService = userSessionService;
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
        UserProfileResponse user = authService.registerStudent(req);
        String token = userSessionService.issueSession("student", user.id());
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(new AuthSuccessResponse(true, user, token));
    }

    @PostMapping("/students/login")
    public AuthSuccessResponse loginStudent(@Valid @RequestBody EmailLoginRequest req) {
        UserProfileResponse user = authService.loginStudent(req);
        String token = userSessionService.issueSession("student", user.id());
        return new AuthSuccessResponse(true, user, token);
    }

    @PostMapping("/enterprises/register")
    public ResponseEntity<AuthSuccessResponse> registerEnterprise(@Valid @RequestBody EnterpriseRegisterRequest req) {
        UserProfileResponse user = authService.registerEnterprise(req);
        String token = userSessionService.issueSession("enterprise", user.id());
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(new AuthSuccessResponse(true, user, token));
    }

    @PostMapping("/enterprises/login")
    public AuthSuccessResponse loginEnterprise(@Valid @RequestBody EmailLoginRequest req) {
        UserProfileResponse user = authService.loginEnterprise(req);
        String token = userSessionService.issueSession("enterprise", user.id());
        return new AuthSuccessResponse(true, user, token);
    }

    // ---------- Authenticated Student & Enterprise Account Settings ----------
    @GetMapping("/account/me")
    public Map<String, Object> accountMe(
        @RequestHeader(value = "Authorization", required = false) String authorization
    ) {
        UserSessionEntity session = userSessionService.requireValidSession(authorization);
        UserProfileResponse profile = authService.getAccountProfile(session.getAccountType(), session.getAccountId());
        return Map.of("user", profile);
    }

    @PostMapping("/account/logout")
    public Map<String, Boolean> accountLogout(
        @RequestHeader(value = "Authorization", required = false) String authorization
    ) {
        userSessionService.revokeToken(authorization);
        return Map.of("success", true);
    }

    @PutMapping("/account/profile")
    public Map<String, Object> updateAccountProfile(
        @RequestHeader(value = "Authorization", required = false) String authorization,
        @Valid @RequestBody UpdateAccountProfileRequest req
    ) {
        UserSessionEntity session = userSessionService.requireValidSession(authorization);
        UserProfileResponse updated = authService.updateAccountProfile(
            session.getAccountType(),
            session.getAccountId(),
            req
        );
        return Map.of("success", true, "user", updated);
    }

    @PostMapping("/account/change-password")
    public Map<String, Boolean> changeOwnPassword(
        @RequestHeader(value = "Authorization", required = false) String authorization,
        @Valid @RequestBody ChangePasswordRequest req
    ) {
        UserSessionEntity session = userSessionService.requireValidSession(authorization);
        authService.changeOwnPassword(session.getAccountType(), session.getAccountId(), req);
        return Map.of("success", true);
    }

    @DeleteMapping("/account")
    public Map<String, Boolean> deleteOwnAccount(
        @RequestHeader(value = "Authorization", required = false) String authorization,
        @Valid @RequestBody DeleteOwnAccountRequest req
    ) {
        UserSessionEntity session = userSessionService.requireValidSession(authorization);
        authService.deleteOwnAccount(session.getAccountType(), session.getAccountId(), req.currentPassword());
        return Map.of("success", true);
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
