package be.studentgo.jobs.service;

import be.studentgo.jobs.domain.Job;
import be.studentgo.jobs.dto.JobsDtos.JobResponse;
import be.studentgo.jobs.dto.JobsDtos.JobSubmitRequest;
import be.studentgo.jobs.repository.JobRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Core business service managing student job offers, moderation state transitions,
 * Belgian statutory minimum wage enforcement (>= 10.00 EUR/h), and server-side anti-scam scoring.
 */
@Service
public class JobDomainService {

    private static final BigDecimal MIN_BELGIAN_WAGE = new BigDecimal("10.00");
    private static final TypeReference<List<String>> STRING_LIST = new TypeReference<>() {};

    private final JobRepository jobRepository;
    private final ScamDetectionService scamDetectionService;
    private final ObjectMapper objectMapper;

    public JobDomainService(
        JobRepository jobRepository,
        ScamDetectionService scamDetectionService,
        ObjectMapper objectMapper
    ) {
        this.jobRepository = jobRepository;
        this.scamDetectionService = scamDetectionService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<JobResponse> listApprovedJobs() {
        return jobRepository.findByStatusOrderByCreatedAtDesc("approved").stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<JobResponse> listAllJobsForAdmin() {
        return jobRepository.findAllByOrderByCreatedAtDesc().stream()
            .map(this::toResponse)
            .toList();
    }

    /**
     * Public enterprise submission: always enters `pending_moderation` with server-side scam scoring.
     */
    @Transactional
    public JobResponse submitEnterpriseJob(JobSubmitRequest req) {
        validateJobInput(req);

        int scamScore = scamDetectionService.computeScamScore(req.title(), req.description());
        Job job = new Job();
        job.setId("job-ent-" + UUID.randomUUID().toString().substring(0, 12));
        applyFields(job, req);
        job.setSource("Direct Employer");
        job.setVerified(false);
        job.setScamScore(scamScore);
        job.setStatus("pending_moderation");

        return toResponse(jobRepository.save(job));
    }

    @Transactional
    public JobResponse adminCreateJob(JobSubmitRequest req) {
        validateJobInput(req);

        Job job = new Job();
        job.setId("job-adm-" + UUID.randomUUID().toString().substring(0, 12));
        applyFields(job, req);
        job.setSource("Direct Employer");
        job.setVerified(req.verified() == null || req.verified());
        job.setScamScore(0);
        job.setStatus(normalizeStatus(req.status(), "approved"));

        return toResponse(jobRepository.save(job));
    }

    @Transactional
    public JobResponse adminUpdateJob(String id, JobSubmitRequest req) {
        validateJobInput(req);

        Job job = jobRepository.findById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Offre d'emploi introuvable."));

        applyFields(job, req);
        if (req.verified() != null) {
            job.setVerified(req.verified());
        }
        if (req.status() != null && !req.status().isBlank()) {
            job.setStatus(normalizeStatus(req.status(), job.getStatus()));
        }

        return toResponse(jobRepository.save(job));
    }

    @Transactional
    public void adminDeleteJob(String id) {
        if (!jobRepository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Offre d'emploi introuvable.");
        }
        jobRepository.deleteById(id);
    }

    /** Rejects offers below the Belgian legal hourly floor or outside the curated sector allowlist. */
    private void validateJobInput(JobSubmitRequest req) {
        if (req.wage() == null || req.wage().compareTo(MIN_BELGIAN_WAGE) < 0) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "Le salaire horaire doit respecter le minimum légal belge (10,00 €/h)."
            );
        }
        if (!scamDetectionService.isValidSector(req.sector())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Secteur non reconnu.");
        }
    }

    private void applyFields(Job job, JobSubmitRequest req) {
        job.setTitle(req.title().trim());
        job.setEmployer(req.employer() != null && !req.employer().isBlank() ? req.employer().trim() : "Votre Entreprise");
        job.setCity(req.city().trim());
        job.setSector(req.sector().trim());
        job.setContractType(scamDetectionService.normalizeContract(req.contractType()));
        job.setWage(req.wage());
        job.setCommuteMinutes(req.commuteMinutes() != null ? req.commuteMinutes() : 15);
        job.setBilingualRequired(Boolean.TRUE.equals(req.bilingual()));
        job.setDescription(req.description().trim());
        job.setLanguagesJson(toJson(req.languages() != null && !req.languages().isEmpty() ? req.languages() : List.of("FR")));
        job.setRequirementsJson(toJson(req.requirements() != null ? req.requirements() : List.of()));
    }

    private String normalizeStatus(String candidate, String fallback) {
        if ("approved".equals(candidate) || "pending_moderation".equals(candidate)) {
            return candidate;
        }
        return fallback;
    }

    private JobResponse toResponse(Job job) {
        return new JobResponse(
            job.getId(),
            job.getTitle(),
            job.getEmployer(),
            job.getCity(),
            job.getCampusProximity(),
            job.getSector(),
            job.getContractType(),
            job.getWage().doubleValue(),
            job.getCommuteMinutes(),
            job.isBilingualRequired(),
            parseList(job.getLanguagesJson(), List.of("FR")),
            job.getDescription(),
            parseList(job.getRequirementsJson(), List.of()),
            job.getSource(),
            job.isVerified(),
            job.getScamScore(),
            job.getStatus(),
            job.getCreatedAt()
        );
    }

    private String toJson(List<String> items) {
        try {
            return objectMapper.writeValueAsString(items);
        } catch (Exception e) {
            return "[]";
        }
    }

    private List<String> parseList(String json, List<String> fallback) {
        if (json == null || json.isBlank()) {
            return fallback;
        }
        try {
            List<String> parsed = objectMapper.readValue(json, STRING_LIST);
            return parsed != null ? parsed : fallback;
        } catch (Exception e) {
            return fallback;
        }
    }
}
