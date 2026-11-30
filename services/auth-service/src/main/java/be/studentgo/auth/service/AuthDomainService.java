package be.studentgo.auth.service;

import be.studentgo.auth.domain.Enterprise;
import be.studentgo.auth.domain.Student;
import be.studentgo.auth.dto.AuthDtos.EmailLoginRequest;
import be.studentgo.auth.dto.AuthDtos.EnterpriseAdminView;
import be.studentgo.auth.dto.AuthDtos.EnterpriseRegisterRequest;
import be.studentgo.auth.dto.AuthDtos.StudentAdminView;
import be.studentgo.auth.dto.AuthDtos.StudentRegisterRequest;
import be.studentgo.auth.dto.AuthDtos.UserProfileResponse;
import be.studentgo.auth.repository.EnterpriseRepository;
import be.studentgo.auth.repository.StudentRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Core domain service handling isolated Student and Enterprise accounts.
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

    public AuthDomainService(
        StudentRepository studentRepository,
        EnterpriseRepository enterpriseRepository,
        BelgianVatValidator vatValidator,
        PasswordEncoder passwordEncoder
    ) {
        this.studentRepository = studentRepository;
        this.enterpriseRepository = enterpriseRepository;
        this.vatValidator = vatValidator;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserProfileResponse registerStudent(StudentRegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (studentRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Un compte étudiant existe déjà avec cet e-mail.");
        }

        Student student = new Student();
        student.setFullName(req.name().trim());
        student.setEmail(email);
        student.setPasswordHash(passwordEncoder.encode(req.password()));
        student.setUniversity(req.university() != null && !req.university().isBlank() ? req.university().trim() : DEFAULT_UNIVERSITY);
        student.setDimonaHoursLogged(0);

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
            studentRepository.deleteById(id);
            return;
        }
        if ("enterprise".equals(type)) {
            if (!enterpriseRepository.existsById(id)) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Compte entreprise introuvable.");
            }
            enterpriseRepository.deleteById(id);
            return;
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Type de compte invalide (student ou enterprise attendu).");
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
            e.isVerified()
        );
    }
}
