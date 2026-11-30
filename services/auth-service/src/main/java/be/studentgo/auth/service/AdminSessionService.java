package be.studentgo.auth.service;

import be.studentgo.auth.domain.Admin;
import be.studentgo.auth.domain.AdminSession;
import be.studentgo.auth.dto.AuthDtos.AdminLoginResponse;
import be.studentgo.auth.dto.AuthDtos.AdminSummary;
import be.studentgo.auth.repository.AdminRepository;
import be.studentgo.auth.repository.AdminSessionRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages Super Admin authentication using BCrypt password verification
 * and 256-bit cryptographically random Bearer tokens stored as SHA-256 hashes.
 */
@Service
public class AdminSessionService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final HexFormat HEX = HexFormat.of();

    private final AdminRepository adminRepository;
    private final AdminSessionRepository sessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final int sessionTtlHours;

    public AdminSessionService(
        AdminRepository adminRepository,
        AdminSessionRepository sessionRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.session.ttl-hours:8}") int sessionTtlHours
    ) {
        this.adminRepository = adminRepository;
        this.sessionRepository = sessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.sessionTtlHours = sessionTtlHours;
    }

    @Transactional
    public AdminLoginResponse login(String username, String rawPassword) {
        String normalized = username == null ? "" : username.trim().toLowerCase();
        Admin admin = adminRepository.findByUsernameIgnoreCase(normalized)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Identifiant ou mot de passe erroné."));

        if (!passwordEncoder.matches(rawPassword, admin.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Identifiant ou mot de passe erroné.");
        }

        sessionRepository.deleteByExpiresAtBefore(LocalDateTime.now());

        byte[] tokenBytes = new byte[32];
        SECURE_RANDOM.nextBytes(tokenBytes);
        String rawToken = HEX.formatHex(tokenBytes);

        AdminSession session = new AdminSession();
        session.setTokenHash(sha256Hex(rawToken));
        session.setAdmin(admin);
        session.setExpiresAt(LocalDateTime.now().plusHours(sessionTtlHours));
        sessionRepository.save(session);

        return new AdminLoginResponse(
            true,
            rawToken,
            new AdminSummary(admin.getUsername(), admin.getDisplayName()),
            sessionTtlHours
        );
    }

    @Transactional
    public void logout(String authorizationHeader) {
        String token = extractBearerToken(authorizationHeader);
        if (token != null) {
            sessionRepository.deleteById(sha256Hex(token));
        }
    }

    @Transactional(readOnly = true)
    public AdminSummary requireValidAdmin(String authorizationHeader) {
        String token = extractBearerToken(authorizationHeader);
        if (token == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentification administrateur requise.");
        }

        AdminSession session = sessionRepository
            .findByTokenHashAndExpiresAtAfter(sha256Hex(token), LocalDateTime.now())
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Session administrateur invalide ou expirée."));

        Admin admin = session.getAdmin();
        return new AdminSummary(admin.getUsername(), admin.getDisplayName());
    }

    public String extractBearerToken(String authorizationHeader) {
        if (authorizationHeader == null) {
            return null;
        }
        String trimmed = authorizationHeader.trim();
        if (!trimmed.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return null;
        }
        String candidate = trimmed.substring(7).trim().toLowerCase();
        return candidate.matches("^[a-f0-9]{64}$") ? candidate : null;
    }

    public static String sha256Hex(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HEX.formatHex(md.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }
}
