package be.studentgo.auth.config;

import be.studentgo.auth.service.LoginRateLimiter;
import be.studentgo.auth.service.LoginRateLimiter.RateLimitResult;
import be.studentgo.auth.service.RateLimitExceededException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Enforces per-IP rate limiting on POST login endpoints before BCrypt/database execution.
 */
@Component
public class LoginRateLimitInterceptor implements HandlerInterceptor {

    private static final Logger log = LoggerFactory.getLogger(LoginRateLimitInterceptor.class);
    private static final int MAX_IP_LENGTH = 64;

    private final LoginRateLimiter rateLimiter;
    private final boolean trustForwardedHeaders;

    public LoginRateLimitInterceptor(
        LoginRateLimiter rateLimiter,
        @Value("${app.rate-limit.login.trust-forwarded-headers:true}") boolean trustForwardedHeaders
    ) {
        this.rateLimiter = rateLimiter;
        this.trustForwardedHeaders = trustForwardedHeaders;
    }

    @Override
    public boolean preHandle(
        HttpServletRequest request,
        HttpServletResponse response,
        Object handler
    ) {
        if (!"POST".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        String clientIp = resolveClientIp(request);
        RateLimitResult result = rateLimiter.tryConsume(clientIp);

        response.setHeader("X-RateLimit-Limit", String.valueOf(result.limit()));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(result.remaining()));

        if (!result.allowed()) {
            log.warn(
                "Login rate limit exceeded for IP={} path={} retryAfter={}s",
                sanitizeForLog(clientIp),
                sanitizeForLog(request.getRequestURI()),
                result.retryAfterSeconds()
            );
            throw new RateLimitExceededException(
                "Trop de tentatives de connexion. Veuillez réessayer dans " + result.retryAfterSeconds() + " s.",
                result.retryAfterSeconds()
            );
        }

        return true;
    }

    String resolveClientIp(HttpServletRequest request) {
        if (trustForwardedHeaders) {
            String forwardedFor = request.getHeader("X-Forwarded-For");
            if (forwardedFor != null && !forwardedFor.isBlank()) {
                int commaIdx = forwardedFor.indexOf(',');
                String first = (commaIdx >= 0 ? forwardedFor.substring(0, commaIdx) : forwardedFor).trim();
                if (!first.isEmpty()) {
                    return truncateIp(first);
                }
            }
            String realIp = request.getHeader("X-Real-IP");
            if (realIp != null && !realIp.isBlank()) {
                return truncateIp(realIp.trim());
            }
        }
        String remoteAddr = request.getRemoteAddr();
        return (remoteAddr != null && !remoteAddr.isBlank()) ? truncateIp(remoteAddr.trim()) : "unknown";
    }

    private static String truncateIp(String ip) {
        return ip.length() > MAX_IP_LENGTH ? ip.substring(0, MAX_IP_LENGTH) : ip;
    }

    private static String sanitizeForLog(String value) {
        if (value == null) {
            return "";
        }
        return value.replace('\r', '_').replace('\n', '_');
    }
}
