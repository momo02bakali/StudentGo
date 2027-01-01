package be.studentgo.jobs.service;

import be.studentgo.jobs.domain.Alert;
import be.studentgo.jobs.domain.Application;
import be.studentgo.jobs.domain.ContactMessage;
import be.studentgo.jobs.domain.Job;
import be.studentgo.jobs.dto.JobsDtos.AlertAdminView;
import be.studentgo.jobs.dto.JobsDtos.AlertSubscribeRequest;
import be.studentgo.jobs.dto.JobsDtos.ApplicationAdminView;
import be.studentgo.jobs.dto.JobsDtos.ApplyJobRequest;
import be.studentgo.jobs.dto.JobsDtos.ContactMessageAdminView;
import be.studentgo.jobs.dto.JobsDtos.ContactMessageRequest;
import be.studentgo.jobs.repository.AlertRepository;
import be.studentgo.jobs.repository.ApplicationRepository;
import be.studentgo.jobs.repository.ContactMessageRepository;
import be.studentgo.jobs.repository.JobRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Persists and queries job applications, e-mail job alerts, and Contact page messages
 * inside the `studentgo_jobs` SQL database.
 */
@Service
public class ApplicationAndAlertService {

    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final AlertRepository alertRepository;
    private final ContactMessageRepository contactMessageRepository;
    private final ObjectMapper objectMapper;

    public ApplicationAndAlertService(
        JobRepository jobRepository,
        ApplicationRepository applicationRepository,
        AlertRepository alertRepository,
        ContactMessageRepository contactMessageRepository,
        ObjectMapper objectMapper
    ) {
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.alertRepository = alertRepository;
        this.contactMessageRepository = contactMessageRepository;
        this.objectMapper = objectMapper;
    }

    /** Records a student application after confirming the referenced job offer exists (404 otherwise). */
    @Transactional
    public String applyToJob(String jobId, ApplyJobRequest req) {
        if (!jobRepository.existsById(jobId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Offre d'emploi introuvable.");
        }

        Application app = new Application();
        app.setId("app-" + UUID.randomUUID().toString().substring(0, 12));
        app.setJobId(jobId);
        app.setCandidateName(req.name().trim());
        app.setCandidateEmail(req.email().trim().toLowerCase());
        app.setPhone(req.phone() != null ? req.phone().trim() : null);
        app.setMessage(req.message() != null ? req.message().trim() : null);
        app.setCvFilename(req.cvFilename() != null ? req.cvFilename().trim() : null);
        app.setStatus("submitted");

        applicationRepository.save(app);
        return app.getId();
    }

    /** Joins submitted applications with their parent job metadata for the Super Admin console. */
    @Transactional(readOnly = true)
    public List<ApplicationAdminView> listApplicationsForAdmin() {
        List<Application> apps = applicationRepository.findAllByOrderByCreatedAtDesc();
        Map<String, Job> jobById = jobRepository.findAll().stream()
            .collect(Collectors.toMap(Job::getId, Function.identity(), (a, b) -> a));

        return apps.stream().map(app -> {
            Job job = jobById.get(app.getJobId());
            return new ApplicationAdminView(
                app.getId(),
                app.getJobId(),
                job != null ? job.getTitle() : app.getJobId(),
                job != null ? job.getEmployer() : "",
                app.getCandidateName(),
                app.getCandidateEmail(),
                app.getPhone(),
                app.getCvFilename(),
                app.getStatus(),
                app.getCreatedAt()
            );
        }).toList();
    }

    @Transactional
    public String subscribeAlert(AlertSubscribeRequest req) {
        Alert alert = new Alert();
        alert.setId("alert-" + UUID.randomUUID().toString().substring(0, 12));
        alert.setEmail(req.email().trim().toLowerCase());
        try {
            alert.setFiltersJson(objectMapper.writeValueAsString(req.filters() != null ? req.filters() : Map.of()));
        } catch (Exception e) {
            alert.setFiltersJson("{}");
        }
        alert.setActive(true);
        alertRepository.save(alert);
        return alert.getId();
    }

    @Transactional(readOnly = true)
    public List<AlertAdminView> listAlertsForAdmin() {
        return alertRepository.findAllByOrderByCreatedAtDesc().stream()
            .map(a -> new AlertAdminView(
                a.getId(),
                a.getEmail(),
                a.getFiltersJson(),
                a.isActive(),
                a.getCreatedAt()
            ))
            .toList();
    }

    @Transactional
    public void deleteAlert(String id) {
        if (!alertRepository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Alerte introuvable.");
        }
        alertRepository.deleteById(id);
    }

    /** Persists a public Contact page inquiry so administrators can triage it in real time. */
    @Transactional
    public String submitContactMessage(ContactMessageRequest req) {
        ContactMessage msg = new ContactMessage();
        msg.setId("msg-" + UUID.randomUUID().toString().substring(0, 12));
        msg.setSenderName(req.name().trim());
        msg.setSenderEmail(req.email().trim().toLowerCase());
        msg.setMessage(req.message().trim());
        msg.setStatus("new");
        contactMessageRepository.save(msg);
        return msg.getId();
    }

    @Transactional(readOnly = true)
    public List<ContactMessageAdminView> listContactMessagesForAdmin() {
        return contactMessageRepository.findAllByOrderByCreatedAtDesc().stream()
            .map(m -> new ContactMessageAdminView(
                m.getId(),
                m.getSenderName(),
                m.getSenderEmail(),
                m.getMessage(),
                m.getStatus(),
                m.getCreatedAt()
            ))
            .toList();
    }

    @Transactional
    public void deleteContactMessage(String id) {
        if (!contactMessageRepository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Message introuvable.");
        }
        contactMessageRepository.deleteById(id);
    }
}
