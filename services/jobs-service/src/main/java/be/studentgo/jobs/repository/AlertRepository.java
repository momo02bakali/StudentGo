package be.studentgo.jobs.repository;

import be.studentgo.jobs.domain.Alert;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AlertRepository extends JpaRepository<Alert, String> {
}
