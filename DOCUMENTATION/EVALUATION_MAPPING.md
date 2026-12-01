# Correspondance Grille d'Évaluation 2026 & Consignes — StudentGo.be

Ce tableau relie chaque exigence du cours (**Slide 6 — Consignes**) et chaque Acquis d'Apprentissage de la **[GRILLE EVALUATION 2026.pdf](../GRILLE%20EVALUATION%202026.pdf)** aux preuves concrètes du dépôt.

---

## 1. Couverture des Consignes du Cours (Slide 6)

| Consigne officielle | Réalisation dans StudentGo | Statut | Preuve dans le dépôt |
| :--- | :--- | :---: | :--- |
| **Cahier des charges / plan d'implémentation + choix techniques justifiés** | User stories, règles Dimona 650h, matrice comparative et plan en 5 tranches verticales. | ✅ | [`CAHIER_DES_CHARGES.md`](./CAHIER_DES_CHARGES.md) |
| **Dépôt GitHub + Licence choisie** | Licence open-source **MIT** à la racine et dépôt structuré prêt pour publication GitHub. | ✅ | [`LICENSE`](../LICENSE), [`README.md`](../README.md) |
| **Couche applicative (avec Framework) — Java Spring Boot conseillé** | **Java 21 + Spring Boot 3.4.5** avec Spring Web, Spring Data JPA, Jakarta Validation. | ✅ | [`services/auth-service/pom.xml`](../services/auth-service/pom.xml), [`services/jobs-service/pom.xml`](../services/jobs-service/pom.xml) |
| **Au moins 2 services indépendants (exécutables sur 2 machines distantes)** | `auth-service` (`:8091`) et `jobs-service` (`:8092`) avec bases séparées et vérification de jeton par HTTP (`AuthServiceClient`). | ✅ | [`AuthServiceClient.java`](../services/jobs-service/src/main/java/be/studentgo/jobs/config/AuthServiceClient.java), [`API_CONTRACT.md`](./API_CONTRACT.md) |
| **Au moins 1 test unitaire couvrant une fonctionnalité majeure** | **21 tests JUnit 5** (7 dans `auth-service`, 14 dans `jobs-service`) + **tests Vitest** côté React. | ✅ | [`AuthServiceIntegrationTest.java`](../services/auth-service/src/test/java/be/studentgo/auth/AuthServiceIntegrationTest.java), [`JobsServiceIntegrationTest.java`](../services/jobs-service/src/test/java/be/studentgo/jobs/JobsServiceIntegrationTest.java), [`domain.test.ts`](../frontend/src/__tests__/domain.test.ts) |
| **Base de données SQL + migrations supportées (Flyway)** | SQL relationnel géré automatiquement au démarrage par **Flyway** (`V1`, `V2`, `V3`) avec `ddl-auto=validate`. | ✅ | [`services/auth-service/src/main/resources/db/migration/`](../services/auth-service/src/main/resources/db/migration/V1__init_auth_schema.sql), [`services/jobs-service/src/main/resources/db/migration/`](../services/jobs-service/src/main/resources/db/migration/V1__init_jobs_schema.sql) |
| **Indépendance SGBD (`AA n°2`)** | Abstraction Spring Data JPA + pilotes MariaDB, PostgreSQL et H2 interchangeables par variable d'environnement uniquement. | ✅ | [`application.yml`](../services/auth-service/src/main/resources/application.yml), [`application-postgres.yml`](../services/auth-service/src/main/resources/application-postgres.yml) |
| **Couche d'interface (avec Framework — React conseillé)** | **React 19 + TypeScript strict + Vite 6**, responsive desktop / demi-écran / mobile. | ✅ | [`frontend/src/App.tsx`](../frontend/src/App.tsx) |
| **Déploiement CI/CD + ≥ 2 images Docker versionnées + GitHub Actions & Release-Please** | **3 images Docker versionnées** (`studentgo-web`, `studentgo-auth`, `studentgo-jobs` sur GHCR), workflow GitHub Actions + `release-please` + déploiement en ligne sur AWS EC2. | ✅ | [`.github/workflows/release.yml`](../.github/workflows/release.yml), [`docker-compose.yml`](../docker-compose.yml), **[http://16.171.182.89](http://16.171.182.89)** |
| **Site accessible en ligne** | Instance AWS EC2 (`eu-north-1`) exécutant les 3 micro-services conteneurisés + MariaDB 10.11 avec migrations Flyway. | ✅ | **[http://16.171.182.89](http://16.171.182.89)** (`GET /api/auth/health`, `GET /api/jobs`) |
| **Agilité & Analyse de sécurité** | Tranches verticales, Red/Green TDD, journal de bord et analyse complète OWASP Top 10. | ✅ | [`SECURITY_ANALYSIS.md`](./SECURITY_ANALYSIS.md), [`JOURNAL_DE_BORD.md`](./JOURNAL_DE_BORD.md) |
