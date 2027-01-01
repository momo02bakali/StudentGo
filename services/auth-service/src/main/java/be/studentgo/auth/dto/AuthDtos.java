package be.studentgo.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Strongly typed Java Records for all Auth Service REST contracts.
 * Password hashes are NEVER included in any response DTO.
 */
public final class AuthDtos {

    private AuthDtos() {}

    public record StudentRegisterRequest(
        @NotBlank(message = "Le nom complet est requis.") @Size(min = 2, max = 150) String name,
        @NotBlank(message = "L'adresse e-mail est requise.") @Email(message = "Format d'e-mail invalide.") String email,
        @NotBlank(message = "Le mot de passe est requis.") @Size(min = 4, max = 128, message = "Le mot de passe doit contenir au moins 4 caractères.") String password,
        @Size(max = 255) String university,
        LocalDate birthDate
    ) {}

    public record EnterpriseRegisterRequest(
        @NotBlank(message = "Le nom de l'entreprise est requis.") @Size(min = 2, max = 255) String companyName,
        @NotBlank(message = "L'adresse e-mail professionnelle est requise.") @Email(message = "Format d'e-mail invalide.") String email,
        @NotBlank(message = "Le mot de passe est requis.") @Size(min = 4, max = 128, message = "Le mot de passe doit contenir au moins 4 caractères.") String password,
        @NotBlank(message = "Le numéro TVA/BCE belge est requis.") @Size(max = 50) String vatNumber,
        @Size(max = 100) String sector,
        @Size(max = 150) String contactName,
        @Size(max = 40) String phone,
        @Size(max = 100) String city,
        @Size(max = 255) String website
    ) {}

    public record EmailLoginRequest(
        @NotBlank(message = "L'adresse e-mail est requise.") @Email(message = "Format d'e-mail invalide.") String email,
        @NotBlank(message = "Le mot de passe est requis.") String password
    ) {}

    public record AdminLoginRequest(
        @NotBlank(message = "Le nom d'utilisateur est requis.") String username,
        @NotBlank(message = "Le mot de passe est requis.") String password
    ) {}

    public record AdminResetPasswordRequest(
        @NotBlank(message = "Le type de compte est requis.") String accountType,
        @NotNull(message = "L'identifiant du compte est requis.") @Positive Long id,
        @NotBlank(message = "Le nouveau mot de passe est requis.") @Size(min = 4, max = 128, message = "Le nouveau mot de passe doit contenir au moins 4 caractères.") String newPassword
    ) {}

    public record UpdateAccountProfileRequest(
        @Size(min = 2, max = 150, message = "Le nom complet doit contenir au moins 2 caractères.") String name,
        @Size(max = 255) String university,
        @Min(value = 0, message = "Les heures Dimona doivent être positives.")
        @Max(value = 1000, message = "Nombre d'heures Dimona invalide.") Integer dimonaHoursLogged,
        @Size(max = 255) String cvFilename,
        LocalDate birthDate,
        @Size(min = 2, max = 255, message = "Le nom de l'entreprise doit contenir au moins 2 caractères.") String companyName,
        @Size(max = 100) String sector,
        @Size(max = 150) String contactName,
        @Size(max = 40) String phone,
        @Size(max = 100) String city,
        @Size(max = 255) String website
    ) {}

    public record ChangePasswordRequest(
        @NotBlank(message = "Le mot de passe actuel est requis.") String currentPassword,
        @NotBlank(message = "Le nouveau mot de passe est requis.")
        @Size(min = 4, max = 128, message = "Le nouveau mot de passe doit contenir au moins 4 caractères.") String newPassword
    ) {}

    public record DeleteOwnAccountRequest(
        @NotBlank(message = "Le mot de passe actuel est requis pour supprimer le compte.") String currentPassword
    ) {}

    public record UserProfileResponse(
        Long id,
        String role,
        String name,
        String email,
        String university,
        Integer dimonaHoursLogged,
        String companyName,
        String vatNumber,
        String sector,
        Boolean verified,
        String cvFilename,
        LocalDate birthDate,
        String contactName,
        String phone,
        String city,
        String website
    ) {}

    public record AuthSuccessResponse(boolean success, UserProfileResponse user, String token) {}

    public record AdminSummary(String username, String name) {}

    public record AdminLoginResponse(boolean success, String token, AdminSummary admin, int expiresInHours) {}

    public record AdminMeResponse(AdminSummary admin) {}

    public record StudentAdminView(
        Long id,
        String fullName,
        String email,
        String university,
        int dimonaHoursLogged,
        LocalDate birthDate,
        String cvFilename,
        String passwordStatus,
        LocalDateTime createdAt
    ) {}

    public record EnterpriseAdminView(
        Long id,
        String companyName,
        String email,
        String vatNumber,
        String sector,
        String contactName,
        String phone,
        String city,
        String website,
        boolean verified,
        String passwordStatus,
        LocalDateTime createdAt
    ) {}

    public record HealthResponse(String status, String service, String database) {}

    public record ErrorResponse(String error) {}
}
