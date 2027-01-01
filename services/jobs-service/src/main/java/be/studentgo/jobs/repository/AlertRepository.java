package be.studentgo.jobs.repository;

import be.studentgo.jobs.domain.Alert;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AlertRepository extends JpaRepository<Alert, String> {
    List<Alert> findAllByOrderByCreatedAtDesc();
}
