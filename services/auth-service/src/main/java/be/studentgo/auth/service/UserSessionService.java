package be.studentgo.auth.service;

import be.studentgo.auth.domain.UserSessionEntity;
import be.studentgo.auth.repository.UserSessionRepository;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages Student and Enterprise authenticated Bearer sessions using 256-bit
 * SecureRandom tokens stored strictly as SHA-256 hashes in SQL.
 */
@Service
public class UserSessionService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final HexFormat HEX = HexFormat.of();

    private final UserSessionRepository sessionRepository;
    private final int userSessionTtlHours;

    public UserSessionService(
        UserSessionRepository sessionRepository,
        @Value("${app.session.user-ttl-hours:24}") int userSessionTtlHours
    ) {
        this.sessionRepository = sessionRepository;
        this.userSessionTtlHours = userSessionTtlHours;
    }

    @Transactional
    public String issueSession(String accountType, Long accountId) {
        sessionRepository.deleteByExpiresAtBefore(LocalDateTime.now());

        byte[] tokenBytes = new byte[32];
        SECURE_RANDOM.nextBytes(tokenBytes);
        String rawToken = HEX.formatHex(tokenBytes);

        UserSessionEntity session = new UserSessionEntity();
        session.setTokenHash(AdminSessionService.sha256Hex(rawToken));
        session.setAccountType(accountType);
        session.setAccountId(accountId);
        session.setExpiresAt(LocalDateTime.now().plusHours(userSessionTtlHours));
        sessionRepository.save(session);

        return rawToken;
    }

    @Transactional(readOnly = true)
    public UserSessionEntity requireValidSession(String authorizationHeader) {
        String token = extractBearerToken(authorizationHeader);
        if (token == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Connexion requise pour accéder aux paramètres du compte.");
        }
        return sessionRepository
            .findByTokenHashAndExpiresAtAfter(AdminSessionService.sha256Hex(token), LocalDateTime.now())
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Session expirée. Veuillez vous reconnecter."));
    }

    @Transactional
    public void revokeToken(String authorizationHeader) {
        String token = extractBearerToken(authorizationHeader);
        if (token != null) {
            sessionRepository.deleteById(AdminSessionService.sha256Hex(token));
        }
    }

    @Transactional
    public void revokeAllForAccount(String accountType, Long accountId) {
        sessionRepository.deleteByAccountTypeAndAccountId(accountType, accountId);
    }

    private String extractBearerToken(String authorizationHeader) {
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
}
