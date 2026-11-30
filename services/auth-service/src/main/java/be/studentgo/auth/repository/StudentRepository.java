package be.studentgo.auth.repository;

import be.studentgo.auth.domain.Student;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    List<Student> findAllByOrderByCreatedAtDescIdDesc();
}
