package be.studentgo.jobs.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Strongly typed Java Records for Jobs Service REST contracts.
 */
public final class JobsDtos {

    private JobsDtos() {}

    public record JobResponse(
        String id,
        String title,
        String employer,
        String city,
        String campusProximity,
        String sector,
        String contractType,
        double wage,
        int commuteMinutes,
        boolean bilingual,
        List<String> languages,
        String description,
        List<String> requirements,
        String source,
        boolean verified,
        int scamScore,
        String status,
        LocalDateTime createdAt
    ) {}

    public record JobSubmitRequest(
        @NotBlank(message = "L'intitulé du poste est requis.") @Size(min = 3, max = 255) String title,
        @Size(max = 255) String employer,
        @NotBlank(message = "La ville est requise.") @Size(max = 100) String city,
        @NotBlank(message = "Le secteur est requis.") @Size(max = 100) String sector,
        String contractType,
        @NotNull(message = "Le salaire horaire est requis.")
        @DecimalMin(value = "10.00", message = "Le salaire horaire doit respecter le minimum légal belge (10,00 €/h).")
        @DecimalMax(value = "999.99", message = "Salaire horaire invalide.")
        BigDecimal wage,
        @Min(1) @Max(180) Integer commuteMinutes,
        Boolean bilingual,
        @NotBlank(message = "La description est requise.") @Size(min = 5, max = 5000) String description,
        List<String> requirements,
        List<String> languages,
        Boolean verified,
        String status
    ) {}

    public record ApplyJobRequest(
        @NotBlank(message = "Le nom complet est requis.") @Size(min = 2, max = 255) String name,
        @NotBlank(message = "L'adresse e-mail est requise.") @Email(message = "Format d'e-mail invalide.") String email,
        @Size(max = 50) String phone,
        @Size(max = 5000) String message,
        @Size(max = 255) String cvFilename
    ) {}

    public record ApplicationAdminView(
        String id,
        String jobId,
        String jobTitle,
        String employer,
        String candidateName,
        String candidateEmail,
        String phone,
        String cvFilename,
        String status,
        LocalDateTime createdAt
    ) {}

    public record AlertSubscribeRequest(
        @NotBlank(message = "Adresse e-mail valide requise.") @Email(message = "Format d'e-mail invalide.") String email,
        Map<String, Object> filters
    ) {}

    public record AlertAdminView(
        String id,
        String email,
        String filtersJson,
        boolean active,
        LocalDateTime createdAt
    ) {}

    public record ContactMessageRequest(
        @NotBlank(message = "Le nom complet est requis.") @Size(min = 2, max = 255) String name,
        @NotBlank(message = "L'adresse e-mail est requise.") @Email(message = "Format d'e-mail invalide.") String email,
        @NotBlank(message = "Le message est requis.") @Size(min = 5, max = 5000, message = "Le message doit contenir au moins 5 caractères.") String message
    ) {}

    public record ContactMessageAdminView(
        String id,
        String senderName,
        String senderEmail,
        String message,
        String status,
        LocalDateTime createdAt
    ) {}

    public record AdminIdentity(String username, String name) {}

    public record HealthResponse(String status, String service, String database) {}

    public record ErrorResponse(String error) {}
}
