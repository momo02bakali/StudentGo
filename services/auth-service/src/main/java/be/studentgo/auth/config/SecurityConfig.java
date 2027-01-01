package be.studentgo.auth.config;

import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Web security and cryptographic configuration for `auth-service`.
 * Registers BCrypt password hashing, a strict CORS origin allowlist, and the
 * per-IP sliding-window rate limiter on login routes before BCrypt runs.
 */
@Configuration
public class SecurityConfig implements WebMvcConfigurer {

    private final List<String> allowedOrigins;
    private final LoginRateLimitInterceptor loginRateLimitInterceptor;

    public SecurityConfig(
        @Value("${app.cors.allowed-origins:http://localhost,http://localhost:5173}") String allowedOriginsCsv,
        LoginRateLimitInterceptor loginRateLimitInterceptor
    ) {
        this.allowedOrigins = Arrays.stream(allowedOriginsCsv.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .toList();
        this.loginRateLimitInterceptor = loginRateLimitInterceptor;
    }

    /** BCrypt cost factor 10 balances brute-force resistance with container CPU limits. */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(10);
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        // Expose rate-limit headers so browser clients can inspect retry windows on HTTP 429.
        registry.addMapping("/api/**")
            .allowedOrigins(allowedOrigins.toArray(String[]::new))
            .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
            .allowedHeaders("Content-Type", "Authorization")
            .exposedHeaders("Retry-After", "X-RateLimit-Limit", "X-RateLimit-Remaining");
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        // Throttle login endpoints before controller/BCrypt execution to prevent credential stuffing.
        registry.addInterceptor(loginRateLimitInterceptor)
            .addPathPatterns(
                "/api/auth/students/login",
                "/api/auth/enterprises/login",
                "/api/auth/admin/login"
            );
    }
}
