package be.studentgo.jobs.repository;

import be.studentgo.jobs.domain.Job;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobRepository extends JpaRepository<Job, String> {
    List<Job> findByStatusOrderByCreatedAtDesc(String status);
    List<Job> findAllByOrderByCreatedAtDesc();
}
