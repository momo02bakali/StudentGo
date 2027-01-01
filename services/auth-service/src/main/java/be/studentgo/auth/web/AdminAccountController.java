package be.studentgo.auth.web;

import be.studentgo.auth.dto.AuthDtos.AdminResetPasswordRequest;
import be.studentgo.auth.dto.AuthDtos.EnterpriseAdminView;
import be.studentgo.auth.dto.AuthDtos.StudentAdminView;
import be.studentgo.auth.service.AdminSessionService;
import be.studentgo.auth.service.AuthDomainService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Super Admin account-management endpoints for viewing isolated student/enterprise lists,
 * forcing BCrypt password resets, and permanently deleting accounts.
 * Every route verifies an active 256-bit admin Bearer session via {@link AdminSessionService}.
 */
@RestController
@RequestMapping("/api/auth/admin")
public class AdminAccountController {

    private final AdminSessionService adminSessionService;
    private final AuthDomainService authService;

    public AdminAccountController(AdminSessionService adminSessionService, AuthDomainService authService) {
        this.adminSessionService = adminSessionService;
        this.authService = authService;
    }

    @GetMapping("/students")
    public List<StudentAdminView> listStudents(
        @RequestHeader(value = "Authorization", required = false) String authorization
    ) {
        adminSessionService.requireValidAdmin(authorization);
        return authService.listStudentsForAdmin();
    }

    @GetMapping("/enterprises")
    public List<EnterpriseAdminView> listEnterprises(
        @RequestHeader(value = "Authorization", required = false) String authorization
    ) {
        adminSessionService.requireValidAdmin(authorization);
        return authService.listEnterprisesForAdmin();
    }

    @PostMapping("/reset-password")
    public Map<String, Object> resetPassword(
        @RequestHeader(value = "Authorization", required = false) String authorization,
        @Valid @RequestBody AdminResetPasswordRequest req
    ) {
        adminSessionService.requireValidAdmin(authorization);
        authService.adminResetPassword(req.accountType(), req.id(), req.newPassword());
        return Map.of("success", true, "accountType", req.accountType(), "id", req.id());
    }

    @DeleteMapping("/accounts/{type}/{id}")
    public Map<String, Object> deleteAccount(
        @RequestHeader(value = "Authorization", required = false) String authorization,
        @PathVariable String type,
        @PathVariable Long id
    ) {
        adminSessionService.requireValidAdmin(authorization);
        authService.adminDeleteAccount(type, id);
        return Map.of("success", true, "deletedType", type, "deletedId", id);
    }
}
