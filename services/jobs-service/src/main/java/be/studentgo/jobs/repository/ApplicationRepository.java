package be.studentgo.jobs.repository;

import be.studentgo.jobs.domain.Application;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApplicationRepository extends JpaRepository<Application, String> {
    List<Application> findAllByOrderByCreatedAtDesc();
}
