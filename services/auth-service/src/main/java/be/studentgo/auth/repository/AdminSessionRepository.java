package be.studentgo.auth.repository;

import be.studentgo.auth.domain.AdminSession;
import java.time.LocalDateTime;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdminSessionRepository extends JpaRepository<AdminSession, String> {
    Optional<AdminSession> findByTokenHashAndExpiresAtAfter(String tokenHash, LocalDateTime now);
    void deleteByExpiresAtBefore(LocalDateTime now);
}
