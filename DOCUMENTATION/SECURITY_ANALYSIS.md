# Analyse de Sécurité — StudentGo.be

Ce document présente l'analyse des risques et les mesures de sécurité mises en œuvre à travers les trois services (`frontend`, `auth-service`, `jobs-service`) et l'infrastructure Docker/CI-CD, conformément au référentiel **OWASP Top 10 (2021)** et au **RGPD (APD Belgique)**.

---

## 1. Surface d'Attaque & Modèle de Menaces

```mermaid
flowchart LR
    Browser["Navigateur (React + TS)"] -->|HTTPS TLS / Let's Encrypt| Caddy["Caddy 2 Reverse Proxy (:443)"]
    Caddy -->|HTTP| Nginx["studentgo-web (Nginx 1.27.4)"]
    Nginx -->|/api/auth/*| Auth["auth-service (:8091)"]
    Nginx -->|/api/jobs/*| Jobs["jobs-service (:8092)"]
    Jobs -->|GET /api/auth/admin/verify| Auth
    Auth -->|JDBC / JPA| AuthDB[("studentgo_auth")]
    Jobs -->|JDBC / JPA| JobsDB[("studentgo_jobs")]
```

Principaux actifs à protéger :
- Identifiants et données personnelles des étudiants et entreprises (RGPD).
- Intégrité du catalogue d'offres (lutte contre les offres frauduleuses / phishing étudiant).
- Accès privilégié à la console d'administration.
- Secrets d'infrastructure (mots de passe SGBD, clés SSH et jetons Docker Hub).

---

## 2. Couverture OWASP Top 10

| Catégorie OWASP | Risque identifié | Mesures implémentées dans StudentGo | Preuve dans le code |
| :--- | :--- | :--- | :--- |
| **A01 — Broken Access Control** | Accès non autorisé aux routes d'administration ou confusion entre comptes étudiants et entreprises. | Tables SQL isolées (`students`, `enterprises`, `admins`). Toutes les routes `/admin/**` exigent un en-tête `Authorization: Bearer <token>` vérifié en base (`auth-service`) ou par appel HTTP inter-services (`AuthServiceClient` dans `jobs-service`). | [`AdminSessionService.java`](../services/auth-service/src/main/java/be/studentgo/auth/service/AdminSessionService.java), [`AuthServiceClient.java`](../services/jobs-service/src/main/java/be/studentgo/jobs/config/AuthServiceClient.java) |
| **A02 — Cryptographic Failures** | Vol de mots de passe ou de jetons de session en cas de fuite SQL. | Mots de passe hachés avec **BCrypt (coût 10)**. Jetons de session admin (8h, `admin_sessions`) et utilisateur (24h, `user_sessions`) générés via `SecureRandom` (256 bits) et stockés uniquement sous forme d'empreinte **SHA-256** (`token_hash`). Jamais de `passwordHash` dans les DTO de réponse. | [`SecurityConfig.java`](../services/auth-service/src/main/java/be/studentgo/auth/config/SecurityConfig.java), [`UserSessionService.java`](../services/auth-service/src/main/java/be/studentgo/auth/service/UserSessionService.java), [`AuthDtos.java`](../services/auth-service/src/main/java/be/studentgo/auth/dto/AuthDtos.java) |
| **A03 — Injection (SQLi / XSS)** | Injection SQL dans les filtres/formulaires ou XSS via une description d'offre piégée. | **SQLi :** Requêtes paramétrées exclusivement via Spring Data JPA / Hibernate (aucune concaténation SQL dynamique). **XSS :** Rendu déclaratif React JSX avec échappement automatique (aucun `dangerouslySetInnerHTML`). | [`JobRepository.java`](../services/jobs-service/src/main/java/be/studentgo/jobs/repository/JobRepository.java), [`JobsView.tsx`](../frontend/src/components/JobsView.tsx) |
| **A04 — Insecure Design** | Publication directe d'arnaques ciblant les étudiants ou salaires illégaux. | Toute offre soumise par une entreprise entre obligatoirement en statut `pending_moderation` (`verified = false`), subit un scoring anti-phishing côté serveur (`ScamDetectionService`) et impose le minimum légal belge (`wage >= 10,00 €/h` en Java + `CHECK` SQL). | [`JobDomainService.java`](../services/jobs-service/src/main/java/be/studentgo/jobs/service/JobDomainService.java), [`ScamDetectionService.java`](../services/jobs-service/src/main/java/be/studentgo/jobs/service/ScamDetectionService.java) |
| **A05 — Security Misconfiguration** | Fuite de stack traces Java/SQL, CORS permissif `*` ou absence d'en-têtes HTTP. | `server.error.include-stacktrace: never`, `GlobalExceptionHandler` renvoyant un message générique en `500`, liste blanche CORS stricte (`CORS_ALLOWED_ORIGINS`) et filtre `SecurityHeadersFilter` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`). | [`GlobalExceptionHandler.java`](../services/auth-service/src/main/java/be/studentgo/auth/web/GlobalExceptionHandler.java), [`SecurityHeadersFilter.java`](../services/auth-service/src/main/java/be/studentgo/auth/config/SecurityHeadersFilter.java) |
| **A06 — Vulnerable Components** | Images Docker `:latest` non reproductibles ou dépendances inventées. | Versions explicites épinglées partout (`Spring Boot 3.4.5`, `eclipse-temurin:21.0.6_7-jre-alpine`, `nginx:1.27.4-alpine`, `mariadb:10.11.11`, `node:22.14.0-alpine`). | [`Dockerfile`](../services/auth-service/Dockerfile), [`docker-compose.yml`](../docker-compose.yml) |
| **A07 — Identification & Auth Failures** | Jetons prédictibles, brute-force sur les connexions ou sessions non révocables. | 32 octets CSPRNG (`SecureRandom`), purge des sessions expirées à chaque connexion, révocation immédiate sur `POST /api/auth/admin/logout` et limitation de débit par IP (fenêtre glissante de 10 tentatives / 60 s avec réponse `429 Too Many Requests` + `Retry-After`) sur `/api/auth/*/login`. | [`AdminSessionService.java`](../services/auth-service/src/main/java/be/studentgo/auth/service/AdminSessionService.java), [`LoginRateLimiter.java`](../services/auth-service/src/main/java/be/studentgo/auth/service/LoginRateLimiter.java), [`LoginRateLimitInterceptor.java`](../services/auth-service/src/main/java/be/studentgo/auth/config/LoginRateLimitInterceptor.java) |
| **A08 — Software & Data Integrity** | Altération manuelle du schéma SQL ou déploiement non testé. | `spring.jpa.hibernate.ddl-auto=validate` + migrations **Flyway** versionnées et vérifiées par somme de contrôle. Le pipeline CI bloque toute release si un test JUnit/Vitest échoue. | [`.github/workflows/release.yml`](../.github/workflows/release.yml) |
| **A09 / Secrets Management** | Mots de passe codés en dur dans Git ou exécution Docker en `root`. | Aucun secret dans le code : injection par variables d'environnement (`.env.example` versionné, `.env` ignoré par `.gitignore`), secrets GitHub Actions chiffrés, et utilisateur non-privilégié `USER appuser` dans les conteneurs Java. | [`.env.example`](../.env.example), [`.gitignore`](../.gitignore) |

---

## 3. Sécurisation en Production & Pistes d'Amélioration

1. **Terminaison TLS (HTTPS — Active en production) :** Un reverse-proxy **Caddy 2** avec certificat automatique **Let's Encrypt** chiffre tout le trafic sur `https://studentgo.16.171.182.89.sslip.io` (redirection permanente HTTP `:80` → HTTPS `:443`), protégeant les identifiants et les jetons Bearer en transit.
2. **Limitation de débit sur les connexions (Rate Limiting — Actif) :** Un intercepteur par IP à fenêtre glissante (`LoginRateLimitInterceptor` + `LoginRateLimiter`, 10 tentatives par 60 s par défaut, configurable par variables d'environnement `LOGIN_RATE_LIMIT_*`) protège `POST /api/auth/students/login`, `/api/auth/enterprises/login` et `/api/auth/admin/login` avant le hachage BCrypt, en renvoyant `429 Too Many Requests` et les en-têtes `Retry-After` / `X-RateLimit-*`. En production, Caddy 2 réécrit `X-Forwarded-For` en bordure avant Nginx.
3. **Conformité RGPD (APD Belgique — Actif) :** Bandeau de consentement cookies trilingue (FR/NL/EN), droit d'accès et de rectification via `PUT /api/auth/account/profile`, et **droit à l'effacement (Art. 17)** via `DELETE /api/auth/account` protégé par vérification BCrypt du mot de passe actuel avec révocation immédiate de toutes les sessions Bearer actives.
4. **Stockage objet des CV :** Remplacer la référence nominale du fichier CV par un téléversement vers un stockage S3 privé avec analyse antivirus ClamAV et URL pré-signées à courte durée de vie.
