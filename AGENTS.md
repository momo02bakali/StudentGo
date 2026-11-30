# Project Rules & Guardrails (AGENTS.md)

## 1. Architecture & Stack Constraints
- **Stack:**
  - **Frontend Service (`frontend/`):** React 19 + TypeScript (strict mode, zero `any`) + Vite + Vitest.
  - **Backend Microservice 1 (`services/auth-service/`):** Java 21+ / Spring Boot 3.4 + Spring Data JPA + Flyway + BCrypt + JUnit 5 (accounts, sessions, admin auth & profiles).
  - **Backend Microservice 2 (`services/jobs-service/`):** Java 21+ / Spring Boot 3.4 + Spring Data JPA + Flyway + RestClient + JUnit 5 (jobs, moderation, anti-scam, applications, alerts).
  - **Database (`db`):** SQL (MariaDB 10.11 / MySQL 8.0 or PostgreSQL via Spring Data JPA + Flyway; H2 in-memory for automated tests) — database-per-service (`studentgo_auth`, `studentgo_jobs`) and swappable via configuration alone (`AA n°2`).
  - **CI/CD & Containers:** 3 versioned Docker images (`studentgo-web`, `studentgo-auth`, `studentgo-jobs`), Docker Compose with named persistent DB volume, GitHub Actions + `release-please`.
- **Microservices:** Maintain strict separation between `auth-service`, `jobs-service`, and `frontend`. Each service can run on a different machine and communicates solely via documented HTTP/JSON REST contracts ([`DOCUMENTATION/API_CONTRACT.md`](./DOCUMENTATION/API_CONTRACT.md)). `jobs-service` verifies admin Bearer tokens over HTTP against `auth-service` (`AUTH_SERVICE_URL`) — never via direct cross-service database queries.
- **Database & Migrations:** Never modify schemas manually (`spring.jpa.hibernate.ddl-auto=validate`) and never break backward compatibility. Every schema change must be a versioned Flyway SQL migration (`V1__...sql`, `V2__...sql`) inside each service's `src/main/resources/db/migration/`.
- **Docker:** Keep all application containers (`frontend`, `auth-service`, `jobs-service`) stateless and non-root. Use named volumes (`db_data`) for persistent database storage. Pin explicit image versions everywhere (never `:latest`).

## 2. Workflow & Agility
- **Plan First:** Before writing code, propose a brief plan and wait for confirmation on any architectural or data-model decision.
- **Vertical Slices:** Implement features in small, complete vertical slices (Migration -> Backend -> Frontend -> Tests) rather than massive multi-layer rewrites.
- **Ask, Don't Guess:** If a business requirement or edge case is ambiguous, ask clarifying questions instead of making silent assumptions.
- **Small Diffs:** Keep changes focused and modular so every diff can be reviewed like a Pull Request.

## 3. Code Quality & Shift Left
- **Strict Typing:** Use strict TypeScript (`"strict": true`, zero `any`) on the frontend and strongly typed Java Records / DTOs + Jakarta Bean Validation (`@Valid`) on the backend.
- **Defensive Programming:** Validate all external inputs at API and service boundaries (JSON syntax, email, 10-digit Belgian VAT, Belgian minimum wage `>= €10.00/h`, sector/contract allowlists, foreign-key existence) and fail fast with clear, actionable error messages.
- **Test-First / Verification:** Write JUnit 5 and Vitest unit/integration tests before or alongside feature code.
- **Red/Green Bug Fixing:** Reproduce bugs with a failing test (Red) before implementing the fix (Green). Run all test suites after every change to verify zero regressions.

## 4. Security & Reliability Guardrails
- **No Hardcoded Secrets:** Never hardcode passwords, API keys, tokens, or database credentials in Java/TS code, `application.yml`, Dockerfiles, or `docker-compose.yml`. Always inject via environment variables and document in `.env.example` (keep `.env` gitignored).
- **Real Dependencies Only:** Never invent or guess Maven artifacts, npm packages, or Docker image tags. Verify every dependency exists and is necessary.
- **Security by Default:** Hash passwords with BCrypt, store SHA-256 hashes of random 256-bit Bearer session tokens, prevent SQL injection (Spring Data JPA parameterized queries) and XSS (React auto-escaping), enforce strict CORS allowlists and HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), and handle exceptions globally without leaking stack traces.
