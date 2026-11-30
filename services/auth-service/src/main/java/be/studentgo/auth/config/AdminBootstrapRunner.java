package be.studentgo.auth.config;

import be.studentgo.auth.domain.Admin;
import be.studentgo.auth.repository.AdminRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Provisions an initial admin account strictly from environment variables
 * (ADMIN_BOOTSTRAP_USERNAME / ADMIN_BOOTSTRAP_PASSWORD) if absent.
 * Zero credentials are hardcoded in source code.
 */
@Component
public class AdminBootstrapRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;
    private final String bootstrapUsername;
    private final String bootstrapPassword;
    private final String bootstrapDisplayName;

    public AdminBootstrapRunner(
        AdminRepository adminRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.admin-bootstrap.username:}") String bootstrapUsername,
        @Value("${app.admin-bootstrap.password:}") String bootstrapPassword,
        @Value("${app.admin-bootstrap.display-name:Admin}") String bootstrapDisplayName
    ) {
        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
        this.bootstrapUsername = bootstrapUsername;
        this.bootstrapPassword = bootstrapPassword;
        this.bootstrapDisplayName = bootstrapDisplayName;
    }

    @Override
    public void run(String... args) {
        if (bootstrapUsername == null || bootstrapUsername.isBlank()
            || bootstrapPassword == null || bootstrapPassword.isBlank()) {
            return;
        }
        String normalized = bootstrapUsername.trim().toLowerCase();
        if (adminRepository.findByUsernameIgnoreCase(normalized).isPresent()) {
            return;
        }
        Admin admin = new Admin();
        admin.setUsername(normalized);
        admin.setPasswordHash(passwordEncoder.encode(bootstrapPassword));
        admin.setDisplayName(bootstrapDisplayName.isBlank() ? normalized : bootstrapDisplayName.trim());
        adminRepository.save(admin);
        log.info("Provisioned bootstrap admin account '{}' via environment configuration.", normalized);
    }
}
