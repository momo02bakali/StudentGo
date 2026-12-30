# StudentGo.be — Plateforme Belge de Jobs Étudiants (Architecture Micro-Services)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Live Demo](https://img.shields.io/badge/En_Ligne_HTTPS-studentgo.16.171.182.89.sslip.io-success)](https://studentgo.16.171.182.89.sslip.io)

🌐 **Site en ligne (Production AWS EC2 — Caddy HTTPS / Let's Encrypt, Docker Compose & GHCR `v1.1.0`) :** **[https://studentgo.16.171.182.89.sslip.io](https://studentgo.16.171.182.89.sslip.io)**

**StudentGo.be** est une application web full-stack distribuée dédiée à l'emploi étudiant en Belgique (contingent légal **Dimona 650h**, estimation des trajets campus SNCB/STIB/TEC/De Lijn, portail Entreprise avec vérification TVA/BCE et console Super Admin).

---

## 🏗️ Architecture Technique

| Composant | Technologie | Port par défaut | Rôle |
| :--- | :--- | :---: | :--- |
| **`frontend/`** (`studentgo-web`) | **React 19 + TypeScript (strict) + Vite 6** (Nginx `1.27.4-alpine`) | `5173` (dev) / `80` (Docker) | Interface utilisateur responsive (FR / NL / EN), portails Étudiant, Entreprise et Super Admin |
| **`services/auth-service/`** (`studentgo-auth`) | **Java 21 + Spring Boot 3.4 + JPA + Flyway + BCrypt** | `8091` | Comptes étudiants & entreprises isolés, sessions Bearer SHA-256, profils & vérification inter-services |
| **`services/jobs-service/`** (`studentgo-jobs`) | **Java 21 + Spring Boot 3.4 + JPA + Flyway + RestClient** | `8092` | Offres d'emploi, modération, détection anti-scam, candidatures & alertes |
| **`db`** | **MariaDB 10.11 / MySQL 8 / PostgreSQL** | `3306` | Base SQL relationnelle isolée par service (`studentgo_auth`, `studentgo_jobs`) |

---

## 🚀 Démarrage Rapide

### Option A — Avec Docker Compose (Recommandé en serveur / prod)

```bash
cp .env.example .env
# Éditez .env avec vos mots de passe DB_PASS, DB_ROOT_PASSWORD et ADMIN_BOOTSTRAP_PASSWORD
docker compose up --build -d
```
Ouvrez ensuite **http://localhost**.

### Option B — Développement Local (Java 21+ & Node.js 22+ avec MariaDB/XAMPP)

1. Démarrez **MySQL / MariaDB** (ex. via XAMPP sur `127.0.0.1:3306`).
2. Lancez les 2 micro-services Spring Boot (Flyway crée et migre automatiquement `studentgo_auth` et `studentgo_jobs`) :
   ```powershell
   # Terminal 1 — Auth Microservice (:8091)
   cd services/auth-service
   $env:AUTH_DB_USER="root"; $env:AUTH_DB_PASS=""; $env:ADMIN_BOOTSTRAP_USERNAME="hades"; $env:ADMIN_BOOTSTRAP_PASSWORD="<votre_mdp>"
   ./mvnw spring-boot:run

   # Terminal 2 — Jobs Microservice (:8092)
   cd services/jobs-service
   $env:JOBS_DB_USER="root"; $env:JOBS_DB_PASS=""; $env:AUTH_SERVICE_URL="http://127.0.0.1:8091"
   ./mvnw spring-boot:run
   ```
3. Lancez l'interface React + Vite :
   ```powershell
   # Terminal 3 — React Frontend (:5173)
   cd frontend
   npm install
   npm run dev
   ```
4. Ouvrez **http://localhost:5173** (console Super Admin : `Ctrl + Shift + A` ou triple-clic sur le logo).

---

## 🧪 Exécution des Tests Automatisés

```bash
# Tests unitaires & d'intégration JUnit 5 — auth-service (7 tests, H2 + Flyway)
cd services/auth-service && ./mvnw test

# Tests unitaires & d'intégration JUnit 5 — jobs-service (14 tests, H2 + Flyway)
cd services/jobs-service && ./mvnw test

# Vérification TypeScript stricte + Tests Vitest + Build — frontend
cd frontend && npm run typecheck && npm test && npm run build
```

---

## 📚 Documentation Complète

- **[Cahier des Charges & Choix Techniques](./DOCUMENTATION/CAHIER_DES_CHARGES.md)**
- **[Dossier Technique d'Architecture](./DOCUMENTATION/TECHNICAL_DOSSIER.md)**
- **[Analyse de Sécurité (OWASP Top 10 & RGPD)](./DOCUMENTATION/SECURITY_ANALYSIS.md)**
- **[Contrats d'API REST Inter-Services](./DOCUMENTATION/API_CONTRACT.md)**
- **[Journal de Bord du Projet](./DOCUMENTATION/JOURNAL_DE_BORD.md)**
- **[Guide de Déploiement Cloud & CI/CD](./PROVIDERS.md)**
