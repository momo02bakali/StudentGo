package be.studentgo.jobs.config;

import be.studentgo.jobs.dto.JobsDtos.AdminIdentity;
import be.studentgo.jobs.service.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Inter-service HTTP client calling `auth-service` (/api/auth/admin/verify)
 * to validate admin Bearer tokens across independent microservice boundaries.
 * Allows `auth-service` and `jobs-service` to run on separate machines.
 */
@Component
public class AuthServiceClient {

    private final RestClient restClient;

    public AuthServiceClient(@Value("${app.auth-service.base-url:http://127.0.0.1:8091}") String authBaseUrl) {
        this.restClient = RestClient.builder()
            .baseUrl(authBaseUrl.replaceAll("/+$", ""))
            .build();
    }

    public AdminIdentity requireValidAdmin(String authorizationHeader) {
        if (authorizationHeader == null || authorizationHeader.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentification administrateur requise.");
        }
        try {
            AdminIdentity admin = restClient.get()
                .uri("/api/auth/admin/verify")
                .header(HttpHeaders.AUTHORIZATION, authorizationHeader)
                .retrieve()
                .body(AdminIdentity.class);
            if (admin == null || admin.username() == null || admin.username().isBlank()) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Session administrateur invalide ou expirée.");
            }
            return admin;
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Session administrateur invalide ou expirée.");
        } catch (HttpClientErrorException ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentification administrateur refusée.");
        } catch (RestClientException ex) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Service d'authentification temporairement indisponible."
            );
        }
    }
}
