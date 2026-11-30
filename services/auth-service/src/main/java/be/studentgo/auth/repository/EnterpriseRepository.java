package be.studentgo.auth.repository;

import be.studentgo.auth.domain.Enterprise;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EnterpriseRepository extends JpaRepository<Enterprise, Long> {
    Optional<Enterprise> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseOrVatNumber(String email, String vatNumber);
    List<Enterprise> findAllByOrderByCreatedAtDescIdDesc();
}
