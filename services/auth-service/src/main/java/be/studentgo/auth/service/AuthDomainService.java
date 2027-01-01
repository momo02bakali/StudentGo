package be.studentgo.auth.service;

import be.studentgo.auth.domain.Enterprise;
import be.studentgo.auth.domain.Student;
import be.studentgo.auth.dto.AuthDtos.ChangePasswordRequest;
import be.studentgo.auth.dto.AuthDtos.EmailLoginRequest;
import be.studentgo.auth.dto.AuthDtos.EnterpriseAdminView;
import be.studentgo.auth.dto.AuthDtos.EnterpriseRegisterRequest;
import be.studentgo.auth.dto.AuthDtos.StudentAdminView;
import be.studentgo.auth.dto.AuthDtos.StudentRegisterRequest;
import be.studentgo.auth.dto.AuthDtos.UpdateAccountProfileRequest;
import be.studentgo.auth.dto.AuthDtos.UserProfileResponse;
import be.studentgo.auth.repository.EnterpriseRepository;
import be.studentgo.auth.repository.StudentRepository;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Core domain service handling isolated Student and Enterprise accounts.
 * Enforces Belgian business rules (10-digit VAT/BCE validation, minimum legal working age of 15),
 * BCrypt password hashing, and session revocation on account deletion (GDPR Art. 17).
 */
@Service
public class AuthDomainService {

    private static final String DEFAULT_UNIVERSITY = "ULB Solbosch / VUB (Bruxelles)";
    private static final String DEFAULT_SECTOR = "Horeca";
    private static final String PASSWORD_STATUS = "bcrypt_protected";

    private final StudentRepository studentRepository;
    private final EnterpriseRepository enterpriseRepository;
    private final BelgianVatValidator vatValidator;
    private final PasswordEncoder passwordEncoder;
    private final UserSessionService userSessionService;

    public AuthDomainService(
        StudentRepository studentRepository,
        EnterpriseRepository enterpriseRepository,
        BelgianVatValidator vatValidator,
        PasswordEncoder passwordEncoder,
        UserSessionService userSessionService
    ) {
        this.studentRepository = studentRepository;
        this.enterpriseRepository = enterpriseRepository;
        this.vatValidator = vatValidator;
        this.passwordEncoder = passwordEncoder;
        this.userSessionService = userSessionService;
    }

    /**
     * Registers a new student in the isolated `students` table with BCrypt password hashing
     * and Belgian legal minimum age validation when a birth date is supplied.
     */
    @Transactional
    public UserProfileResponse registerStudent(StudentRegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (studentRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Un compte étudiant existe déjà avec cet e-mail.");
        }

        if (req.birthDate() != null) {
            validateBirthDate(req.birthDate());
        }

        Student student = new Student();
        student.setFullName(req.name().trim());
        student.setEmail(email);
        student.setPasswordHash(passwordEncoder.encode(req.password()));
        student.setUniversity(req.university() != null && !req.university().isBlank() ? req.university().trim() : DEFAULT_UNIVERSITY);
        student.setDimonaHoursLogged(0);
        student.setBirthDate(req.birthDate());

        Student saved = studentRepository.save(student);
        return toStudentProfile(saved);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse loginStudent(EmailLoginRequest req) {
        String email = req.email().trim().toLowerCase();
        Student student = studentRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "E-mail étudiant ou mot de passe incorrect."));

        if (!passwordEncoder.matches(req.password(), student.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "E-mail étudiant ou mot de passe incorrect.");
        }
        return toStudentProfile(student);
    }

    /**
     * Registers a Belgian enterprise after validating its 10-digit VAT/BCE number and sector,
     * rejecting duplicate e-mail addresses or VAT numbers with HTTP 409.
     */
    @Transactional
    public UserProfileResponse registerEnterprise(EnterpriseRegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        String vat = req.vatNumber().trim();
        String sector = req.sector() != null && !req.sector().isBlank() ? req.sector().trim() : DEFAULT_SECTOR;

        if (!vatValidator.isValidBelgianVat(vat)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "Format du numéro TVA/BCE belge invalide (10 chiffres attendus, ex: BE 0123.456.789)."
            );
        }
        if (!vatValidator.isValidSector(sector)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Secteur non reconnu.");
        }
        if (enterpriseRepository.existsByEmailIgnoreCaseOrVatNumber(email, vat)) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "Une entreprise est déjà enregistrée avec cet e-mail ou ce numéro BCE/TVA."
            );
        }

        Enterprise enterprise = new Enterprise();
        enterprise.setCompanyName(req.companyName().trim());
        enterprise.setEmail(email);
        enterprise.setPasswordHash(passwordEncoder.encode(req.password()));
        enterprise.setVatNumber(vat);
        enterprise.setSector(sector);
        enterprise.setContactName(cleanOptional(req.contactName()));
        enterprise.setPhone(cleanOptional(req.phone()));
        enterprise.setCity(cleanOptional(req.city()));
        enterprise.setWebsite(cleanOptional(req.website()));
        enterprise.setVerified(true);

        Enterprise saved = enterpriseRepository.save(enterprise);
        return toEnterpriseProfile(saved);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse loginEnterprise(EmailLoginRequest req) {
        String email = req.email().trim().toLowerCase();
        Enterprise enterprise = enterpriseRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "E-mail entreprise ou mot de passe incorrect."));

        if (!passwordEncoder.matches(req.password(), enterprise.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "E-mail entreprise ou mot de passe incorrect.");
        }
        return toEnterpriseProfile(enterprise);
    }

    @Transactional(readOnly = true)
    public List<StudentAdminView> listStudentsForAdmin() {
        return studentRepository.findAllByOrderByCreatedAtDescIdDesc().stream()
            .map(s -> new StudentAdminView(
                s.getId(),
                s.getFullName(),
                s.getEmail(),
                s.getUniversity(),
                s.getDimonaHoursLogged(),
                s.getBirthDate(),
                s.getCvFilename(),
                PASSWORD_STATUS,
                s.getCreatedAt()
            ))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<EnterpriseAdminView> listEnterprisesForAdmin() {
        return enterpriseRepository.findAllByOrderByCreatedAtDescIdDesc().stream()
            .map(e -> new EnterpriseAdminView(
                e.getId(),
                e.getCompanyName(),
                e.getEmail(),
                e.getVatNumber(),
                e.getSector(),
                e.getContactName(),
                e.getPhone(),
                e.getCity(),
                e.getWebsite(),
                e.isVerified(),
                PASSWORD_STATUS,
                e.getCreatedAt()
            ))
            .toList();
    }

    @Transactional
    public void adminResetPassword(String accountType, Long id, String newPassword) {
        String type = accountType == null ? "" : accountType.trim().toLowerCase();
        String encoded = passwordEncoder.encode(newPassword);

        if ("student".equals(type)) {
            Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Compte étudiant introuvable."));
            student.setPasswordHash(encoded);
            studentRepository.save(student);
            return;
        }
        if ("enterprise".equals(type)) {
            Enterprise enterprise = enterpriseRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Compte entreprise introuvable."));
            enterprise.setPasswordHash(encoded);
            enterpriseRepository.save(enterprise);
            return;
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Type de compte invalide (student ou enterprise attendu).");
    }

    @Transactional
    public void adminDeleteAccount(String accountType, Long id) {
        String type = accountType == null ? "" : accountType.trim().toLowerCase();
        if ("student".equals(type)) {
            if (!studentRepository.existsById(id)) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Compte étudiant introuvable.");
            }
            userSessionService.revokeAllForAccount("student", id);
            studentRepository.deleteById(id);
            return;
        }
        if ("enterprise".equals(type)) {
            if (!enterpriseRepository.existsById(id)) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Compte entreprise introuvable.");
            }
            userSessionService.revokeAllForAccount("enterprise", id);
            enterpriseRepository.deleteById(id);
            return;
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Type de compte invalide (student ou enterprise attendu).");
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getAccountProfile(String accountType, Long id) {
        if ("student".equals(accountType)) {
            Student s = studentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Compte introuvable."));
            return toStudentProfile(s);
        }
        if ("enterprise".equals(accountType)) {
            Enterprise e = enterpriseRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Compte introuvable."));
            return toEnterpriseProfile(e);
        }
        throw new ApiException(HttpStatus.UNAUTHORIZED, "Session invalide.");
    }

    @Transactional
    public UserProfileResponse updateAccountProfile(String accountType, Long id, UpdateAccountProfileRequest req) {
        if ("student".equals(accountType)) {
            Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Compte étudiant introuvable."));
            if (req.name() != null && !req.name().isBlank()) {
                student.setFullName(req.name().trim());
            }
            if (req.university() != null && !req.university().isBlank()) {
                student.setUniversity(req.university().trim());
            }
            if (req.dimonaHoursLogged() != null) {
                student.setDimonaHoursLogged(req.dimonaHoursLogged());
            }
            if (req.cvFilename() != null) {
                String cleanCv = req.cvFilename().trim();
                student.setCvFilename(cleanCv.isEmpty() ? null : cleanCv);
            }
            if (req.birthDate() != null) {
                validateBirthDate(req.birthDate());
                student.setBirthDate(req.birthDate());
            }
            return toStudentProfile(studentRepository.save(student));
        }
        if ("enterprise".equals(accountType)) {
            Enterprise enterprise = enterpriseRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Compte entreprise introuvable."));
            if (req.companyName() != null && !req.companyName().isBlank()) {
                enterprise.setCompanyName(req.companyName().trim());
            }
            if (req.sector() != null && !req.sector().isBlank()) {
                String cleanSector = req.sector().trim();
                if (!vatValidator.isValidSector(cleanSector)) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Secteur non reconnu.");
                }
                enterprise.setSector(cleanSector);
            }
            if (req.contactName() != null) {
                enterprise.setContactName(cleanOptional(req.contactName()));
            }
            if (req.phone() != null) {
                enterprise.setPhone(cleanOptional(req.phone()));
            }
            if (req.city() != null) {
                enterprise.setCity(cleanOptional(req.city()));
            }
            if (req.website() != null) {
                enterprise.setWebsite(cleanOptional(req.website()));
            }
            return toEnterpriseProfile(enterpriseRepository.save(enterprise));
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Type de compte invalide.");
    }

    /**
     * Changes an authenticated user's password only after confirming the current BCrypt hash.
     */
    @Transactional
    public void changeOwnPassword(String accountType, Long id, ChangePasswordRequest req) {
        if ("student".equals(accountType)) {
            Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Compte étudiant introuvable."));
            if (!passwordEncoder.matches(req.currentPassword(), student.getPasswordHash())) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Mot de passe actuel incorrect.");
            }
            student.setPasswordHash(passwordEncoder.encode(req.newPassword()));
            studentRepository.save(student);
            return;
        }
        if ("enterprise".equals(accountType)) {
            Enterprise enterprise = enterpriseRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Compte entreprise introuvable."));
            if (!passwordEncoder.matches(req.currentPassword(), enterprise.getPasswordHash())) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Mot de passe actuel incorrect.");
            }
            enterprise.setPasswordHash(passwordEncoder.encode(req.newPassword()));
            enterpriseRepository.save(enterprise);
            return;
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Type de compte invalide.");
    }

    /**
     * Permanently deletes the caller's own account (GDPR Art. 17 right to erasure) after
     * verifying their current password and revoking every active Bearer session.
     */
    @Transactional
    public void deleteOwnAccount(String accountType, Long id, String currentPassword) {
        if ("student".equals(accountType)) {
            Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Compte étudiant introuvable."));
            if (!passwordEncoder.matches(currentPassword, student.getPasswordHash())) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Mot de passe actuel incorrect.");
            }
            userSessionService.revokeAllForAccount("student", id);
            studentRepository.delete(student);
            return;
        }
        if ("enterprise".equals(accountType)) {
            Enterprise enterprise = enterpriseRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Compte entreprise introuvable."));
            if (!passwordEncoder.matches(currentPassword, enterprise.getPasswordHash())) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Mot de passe actuel incorrect.");
            }
            userSessionService.revokeAllForAccount("enterprise", id);
            enterpriseRepository.delete(enterprise);
            return;
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Type de compte invalide.");
    }

    /** Enforces Belgian student employment age rules (at least 15 years old, realistic upper bound). */
    private void validateBirthDate(LocalDate birthDate) {
        LocalDate today = LocalDate.now();
        if (birthDate.isAfter(today)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La date de naissance ne peut pas être dans le futur.");
        }
        int age = Period.between(birthDate, today).getYears();
        if (age < 15) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "L'âge minimum légal pour un job étudiant en Belgique est de 15 ans."
            );
        }
        if (age > 80) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Date de naissance invalide.");
        }
    }

    private String cleanOptional(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private UserProfileResponse toStudentProfile(Student s) {
        return new UserProfileResponse(
            s.getId(),
            "student",
            s.getFullName(),
            s.getEmail(),
            s.getUniversity(),
            s.getDimonaHoursLogged(),
            null,
            null,
            null,
            null,
            s.getCvFilename(),
            s.getBirthDate(),
            null,
            null,
            null,
            null
        );
    }

    private UserProfileResponse toEnterpriseProfile(Enterprise e) {
        return new UserProfileResponse(
            e.getId(),
            "enterprise",
            e.getCompanyName(),
            e.getEmail(),
            null,
            null,
            e.getCompanyName(),
            e.getVatNumber(),
            e.getSector(),
            e.isVerified(),
            null,
            null,
            e.getContactName(),
            e.getPhone(),
            e.getCity(),
            e.getWebsite()
        );
    }
}
