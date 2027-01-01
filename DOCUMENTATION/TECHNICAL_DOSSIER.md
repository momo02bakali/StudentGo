# Dossier Technique — StudentGo.be (Architecture Micro-Services v3.0)

**Unité d'Enseignement :** Projet d'intégration de développement (`7534 35 U32 D2`) — EAFC Namur-Cadets  
**Version :** 3.0.0 — React 19 + TypeScript • 2 Micro-Services Java Spring Boot 3.4 • Flyway • SQL • Docker CI/CD

---

## 1. Architecture Globale & Séparation en Micro-Services

```mermaid
flowchart TB
    subgraph Client["Couche d'Interface (studentgo-web)"]
        UI["React 19 + TypeScript + Vite\n(Nginx 1.27.4-alpine)"]
    end

    subgraph AppLayer["Couche Applicative (2 Micro-Services Indépendants)"]
        Auth["auth-service (:8091)\nSpring Boot 3.4 + JPA + Flyway + BCrypt"]
        Jobs["jobs-service (:8092)\nSpring Boot 3.4 + JPA + Flyway + RestClient"]
    end

    subgraph DataLayer["Couche Données (Database-per-Service — MariaDB / PostgreSQL)"]
        DB1[("studentgo_auth\nstudents, enterprises,\nadmins, admin_sessions, user_sessions")]
        DB2[("studentgo_jobs\njobs, applications,\nalerts, contact_messages")]
    end

    UI -->|"HTTP/JSON /api/auth/*"| Auth
    UI -->|"HTTP/JSON /api/jobs/*"| Jobs
    Jobs -->|"HTTP GET /api/auth/admin/verify"| Auth
    Auth --> DB1
    Jobs --> DB2
```

- **Exécution distribuée :** `frontend`, `auth-service` et `jobs-service` ne partagent aucun état en mémoire ni aucun accès croisé aux tables SQL. Il suffit de définir `AUTH_SERVICE_URL` et `JOBS_SERVICE_URL` pour exécuter chaque service sur une machine distincte.
- **Indépendance vis-à-vis du SGBD (`AA n°2`) :** Les deux services utilisent **Spring Data JPA** et embarquent à la fois les pilotes JDBC **MariaDB/MySQL**, **PostgreSQL** et **H2**. Le changement de moteur SQL s'effectue uniquement par configuration (`AUTH_DB_URL`, `JOBS_DB_URL` et `SPRING_PROFILES_ACTIVE=postgres` pour les migrations PostgreSQL d'`auth-service`) sans modifier une seule ligne de code Java.

---

## 2. Arborescence du Dépôt

```text
/
├── LICENSE                                  # Licence open-source MIT
├── .env.example                             # Modèle des variables d'environnement (0 secret commité)
├── docker-compose.yml                       # Orchestration des 3 services + MariaDB (volume db_data)
├── .github/workflows/release.yml            # CI (JUnit + Vitest + Docker) + Release-Please (3 images)
├── frontend/                                # Service UI — React 19 + TypeScript strict + Vite + Vitest
│   ├── Dockerfile                           # Build Node 22 -> Nginx 1.27.4-alpine stateless
│   ├── nginx.conf.template                  # Reverse-proxy dynamique vers AUTH_SERVICE_URL & JOBS_SERVICE_URL
│   └── src/                                 # Composants typés, clients REST, logique Dimona & tests Vitest
├── services/
│   ├── auth-service/                        # Micro-service 1 — Comptes, sessions Bearer SHA-256, admin
│   │   ├── Dockerfile                       # Build Maven 3.9.9 -> Temurin 21 JRE non-root
│   │   ├── pom.xml                          # Spring Boot 3.4.5, JPA, Validation, BCrypt, Flyway, JUnit 5
│   │   └── src/main/resources/db/migration/ # V1__init, V2__user_sessions_and_cv, V3__birthdate_and_enterprise (+ PostgreSQL)
│   └── jobs-service/                        # Micro-service 2 — Offres, modération, anti-scam, candidatures, messages
│       ├── Dockerfile                       # Build Maven 3.9.9 -> Temurin 21 JRE non-root
│       ├── pom.xml                          # Spring Boot 3.4.5, JPA, Validation, RestClient, Flyway, JUnit 5
│       └── src/main/resources/db/migration/ # V1__init, V2__seed_jobs, V3__indexes, V4__contact_messages
└── DOCUMENTATION/
    ├── CAHIER_DES_CHARGES.md                # Spécifications, user stories, plan & choix justifiés
    ├── TECHNICAL_DOSSIER.md                 # Ce dossier d'architecture
    ├── SECURITY_ANALYSIS.md                 # Analyse OWASP Top 10 & RGPD
    ├── API_CONTRACT.md                      # Contrats HTTP/JSON des 2 micro-services
    └── JOURNAL_DE_BORD.md                   # Journal de bord des itérations agiles
```

---

## 3. Tests Automatisés & Pipeline CI/CD

- **`auth-service` (`./mvnw test`) :** **15 tests JUnit 5 / MockMvc** (santé & en-têtes HTTP, inscription/connexion étudiant avec date de naissance `>= 15 ans` et jeton Bearer SHA-256, isolation stricte étudiant vs entreprise, rejet TVA belge invalide, paramètres de compte / CV PDF / coordonnées entreprise / changement MDP / suppression de compte, cycle complet Super Admin + vérification inter-services + révocation logout, limitation de débit par IP `429`).
- **`jobs-service` (`./mvnw test`) :** **15 tests JUnit 5 / MockMvc** (détection anti-scam, hachage SHA-256 déterministe, soumission entreprise en `pending_moderation`, contrôle du salaire minimum belge `>= 10,00 €/h`, candidatures, alertes, messages de contact persistés en SQL, protection 401 via mock `AuthServiceClient`, modération complète).
- **`frontend` (`npm run typecheck && npm test && npm run build`) :** Vérification TypeScript stricte (`0` erreur) + **8 tests unitaires Vitest** + build de production Vite.
- **Release-Please & GHCR (Docker Hub en option) :** À chaque fusion d'une Release PR sur `main`, GitHub Actions publie automatiquement les **3 images Docker versionnées** (`studentgo-web:<v>`, `studentgo-auth:<v>`, `studentgo-jobs:<v>`) sur GitHub Container Registry (et sur Docker Hub si les secrets correspondants sont définis) et met à jour le serveur distant par SSH.
