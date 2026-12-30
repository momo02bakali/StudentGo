# 📓 Journal de Bord & Suivi d'Avancement — Projet StudentGo.be

**Unité d’enseignement :** Projet d’intégration de développement (`7534 35 U32 D2`)  
**Section :** Bachelier en informatique de gestion — EAFC Namur-Cadets  
**Chargé de cours :** M. Yolan FERY  
**Année académique :** 2026–2027  
**Rythme de travail :** 2 séances par semaine (**Mardi** : travail personnel / recherche & **Jeudi** : séance de cours / intégration)  
**Période couverte :** Septembre 2026 – 12 Novembre 2026 (2 mois)

---

## 🗓️ Semaine 1 — Analyse & Cahier des Charges (AA n°1)

### 📅 Mardi 22 Septembre 2026 (Travail autonome — 3h)
- **Objectif :** Définition du sujet de projet et étude du marché belge des jobs étudiants.
- **Travaux réalisés :**
  - Analyse des besoins spécifiques aux étudiants en Belgique : nouveau contingent légal **Dimona de 650 heures/an** (cotisation ONSS réduite à 2,71%), bilinguisme FR/NL, et proximité des campus universitaires (UNamur, ULB, UCLouvain, ULiège, KU Leuven, UGent).
  - Rédaction de la première version du **Cahier des Charges fonctionnel** (double portail Étudiant & Entreprise).

### 📅 Jeudi 24 Septembre 2026 (Séance du Jeudi — 4h)
- **Objectif :** Initialisation du projet, choix techniques et maquettage de l'interface.
- **Travaux réalisés :**
  - Prise de connaissance de la grille d'évaluation officielle du cours.
  - Initialisation du dépôt de code, configuration du linter (`.oxlintrc.json`) et de `.gitignore`.
  - Création de la structure de base, des icônes et du premier schéma de données SQL.
  - Validation des choix techniques pour répondre aux critères d'architecture **Multi-Tiers** et **Micro-services**.

---

## 🗓️ Semaine 2 — Maquettage UI & Présentation du Concept

### 📅 Mardi 29 Septembre 2026 (Travail autonome — 3h)
- **Objectif :** Conception de l'interface utilisateur et préparation des données de démonstration.
- **Travaux réalisés :**
  - Création du jeu de données initial réaliste (`mockJobs.js`) couvrant 8 secteurs en Belgique (Horeca, Retail, Office/Admin, Event, Tutoring, Logistics, Tech, Healthcare).
  - Conception de la barre de navigation, de la section Hero avec recherche multicritères et des cartes d'offres d'emploi.

### 📅 Jeudi 1er Octobre 2026 (Séance du Jeudi — 3h30)
- **Objectif :** Support de présentation et développement des outils étudiants.
- **Travaux réalisés :**
  - Finalisation du support de présentation PowerPoint (`presentation/StudentB_Go.pptx`) présentant le cahier des charges et l'architecture.
  - Développement de la logique du **Calculateur de Contingent Dimona 650h** (calcul du solde d'heures et de l'économie de cotisations ONSS par rapport au taux classique de 13,07%).

---

## 🗓️ Semaine 3 — Architecture Multi-Tiers, Micro-services & Base MySQL (AA n°1 & AA n°2)

### 📅 Mardi 6 Octobre 2026 (Travail autonome — 3h30)
- **Objectif :** Découpage en Micro-services et utilitaires métier.
- **Travaux réalisés :**
  - Création de la couche **Business Logic / Utils** (`formatters.js` et `validators.js`) : normalisation des villes belges, validation du numéro de TVA/BCE belge (`BE 0123.456.789`), vérification du salaire minimum légal (`>= 10.00 €/h`) et détection anti-phishing (`detectScamKeywords`).
  - Création des 7 services métier indépendants (`AuthService`, `JobService`, `UserService`, `ApplicationService`, `AlertService`, `IngestionService`, `ModerationService`).

### 📅 Jeudi 8 Octobre 2026 (Séance du Jeudi — 4h)
- **Objectif :** Implémentation de la base de données MySQL sous XAMPP et indépendance des données (Repository Pattern).
- **Travaux réalisés :**
  - Création du schéma relationnel MySQL (`dbSchema_mysql.sql`) pour **phpMyAdmin (XAMPP)** avec clés primaires, index B-Tree (`idx_jobs_city`, `idx_jobs_sector`, `idx_jobs_wage`) et contrainte d'intégrité `CHECK (wage >= 10.00)`.
  - Développement de la couche d'abstraction **Repository** (`JobRepository.js`, `MySQLJobRepository.js`, `FavoriteRepository.js`, `AlertRepository.js`, `UserRepository.js`) permettant de changer de base de données sans impacter l'application (**AA n°2**).
  - Écriture de la suite de **15 tests unitaires et d'intégration** (`tests/unit_tests.test.js`) validant l'ensemble de la logique métier.

---

## 🗓️ Semaine 4 — Dossier Technique, Identité Visuelle & Console Admin

### 📅 Mardi 13 Octobre 2026 (Travail autonome — 3h)
- **Objectif :** Création de l'identité graphique et du calculateur de trajet campus.
- **Travaux réalisés :**
  - Intégration des logos officiels (`logo.png`, `logo-white.png`, `favicon.png`).
  - Développement du **Calculateur de Trajet Campus** estimant les temps de transport (SNCB / STIB / TEC / De Lijn) depuis 6 grands pôles universitaires belges.

### 📅 Jeudi 15 Octobre 2026 (Séance du Jeudi — 4h)
- **Objectif :** Rédaction du Dossier Technique et création de la barre Super Admin.
- **Travaux réalisés :**
  - Rédaction complète du **Dossier Technique** (`DOCUMENTATION/TECHNICAL_DOSSIER.md`) et des schémas d'architecture.
  - Développement de la barre de commande **Super Admin** permettant le passage en mode édition directe sur les annonces.

---

## 🗓️ Semaine 5 — Tableau de Bord de Modération & Pipeline d'Ingestion

### 📅 Mardi 20 Octobre 2026 (Travail autonome — 3h)
- **Objectif :** Moteur d'ingestion et dédoublonnage SHA-256.
- **Travaux réalisés :**
  - Mise au point du script d'ingestion (`scrapers/import_jobs.js`) générant une empreinte **SHA-256** unique par offre (titre + employeur + ville) pour bloquer les doublons.
  - Filtrage automatique des annonces suspectes (mots-clés `crypto`, `avance de frais`, `telegram`) vers la file de modération (`pending_moderation`).

### 📅 Jeudi 22 Octobre 2026 (Séance du Jeudi — 3h30)
- **Objectif :** Finalisation du Tableau de Bord Admin & Statistiques.
- **Travaux réalisés :**
  - Intégration de la console de modération Admin avec filtres par statut (*Tous*, *En Attente*, *Approuvés*), approbation/rejet en un clic et déclencheur d'ingestion en direct.

---

## 🗓️ Semaine 6 — Portail Entreprise & Internationalisation (FR / NL / EN)

### 📅 Mardi 27 Octobre 2026 (Travail autonome — 3h)
- **Objectif :** Traduction trilingue complète du portail.
- **Travaux réalisés :**
  - Enrichissement du dictionnaire de traduction (`translations.js`) en **Français (FR)**, **Néerlandais (NL)** et **Anglais (EN)** pour couvrir l'ensemble des composants, formulaires et messages d'état.

### 📅 Jeudi 29 Octobre 2026 (Séance du Jeudi — 3h30)
- **Objectif :** Développement du Portail Recruteur / Entreprise.
- **Travaux réalisés :**
  - Création de l'espace **Entreprise** comprenant :
    1. Le formulaire de publication directe d'offre étudiante Dimona 650h.
    2. L'onglet de suivi des **Candidats Réceptionnés** avec affichage de leur contingent d'heures restantes.
    3. Les formules de recrutement (*Offre Découverte Gratuite* & *Offre Vedette Campus*).

---

## 🗓️ Semaine 7 — Modales d'Administration CRUD & Conformité RGPD

### 📅 Mardi 3 Novembre 2026 (Travail autonome — 3h30)
- **Objectif :** Modales de création/édition d'offres et candidatures étudiantes.
- **Travaux réalisés :**
  - Développement de l'éditeur maître permettant à l'administrateur de créer, modifier ou supprimer n'importe quelle offre en direct.
  - Ajout du formulaire de **Candidature Rapide** avec dépôt de fichier CV / attestation *Student@work* dans la modale de détail d'une offre.

### 📅 Jeudi 5 Novembre 2026 (Séance du Jeudi — 3h30)
- **Objectif :** Conformité légale belge (RGPD) et mise en place du pipeline CI/CD Docker (modèle du cours).
- **Travaux réalisés :**
  - Création de la **Modale Légale** à 3 onglets : *Mentions Légales (BCE)*, *Politique RGPD & Vie Privée (APD Belgique)* et *CGU & Cadre Légal Dimona 650h*.
  - Intégration de la **Bannière Cookies RGPD** avec mémorisation du choix utilisateur (`Accepter tout` / `Essentiels seuls`).
  - Étude et intégration de l'architecture CI/CD du cours (`Dockerfile` Nginx Alpine, `docker-compose.yml`, `PROVIDERS.md` et workflow GitHub Actions `.github/workflows/release.yml` avec `release-please`, Docker Hub et déploiement SSH).

---

## 🗓️ Semaine 8 — Sécurisation Serveur PHP/MySQL, Refonte Structurelle & Déploiement (AA n°2 & AA n°3)

### 📅 Mardi 10 Novembre 2026 (Travail autonome — 3h30)
- **Objectif :** Sécurisation de l'authentification Admin et extension de la base MySQL.
- **Travaux réalisés :**
  - Mise à niveau de l'API PHP (`api/index.php`) et de la base de données MySQL (`studentgo_db`) avec les tables `admins`, `admin_sessions` et `applications`.
  - Implémentation de l'authentification serveur par hachage **Bcrypt (`password_verify`)** et jetons de session **Bearer SHA-256** (suppression de tout mot de passe en dur côté client).
  - Finalisation du pipeline `.github/workflows/release.yml` (étape `test` validant les 15 tests unitaires + conteneur Docker sur le port 8080 avec `curl` et `grep "<h1"`, suivie de l'étape `release` vers Docker Hub et le serveur central Ubuntu via SSH).

### 📅 Jeudi 12 Novembre 2026 (Séance du Jeudi — 4h)
- **Objectif :** Standardisation finale de l'arborescence web, Light Theme et déploiement sur le serveur central XAMPP.
- **Travaux réalisés :**
  - Restructuration complète du projet selon l'architecture web standardisée :
    - `/css/style.css` (Feuille de styles Light Theme haute lisibilité)
    - `/images/` (Logos et icônes du portail)
    - `/js/` (`main.js` + architecture modulaire `data/`, `utils/`, `repositories/`, `services/`)
    - `/pages/` (`about.html` et `contact.html`)
    - `/api/` (`index.php` et `dbSchema_mysql.sql` complet à 6 tables)
    - `index.html` (Point d'entrée sémantique HTML5)
  - Nettoyage des fichiers inutiles et synchronisation complète avec `C:\xampp\htdocs\studentgo\`.
  - Validation finale : **15/15 tests unitaires réussis** (`npm test`) et **0 erreur au linter** (`npm run lint`).



---

## 🗓️ Semaine 9 — Architecture Micro-Services Spring Boot 3.4 + React 19/TypeScript, Flyway & CI/CD Multi-Images (v3.0)

**Objectifs :** Aligner intégralement la plateforme sur les consignes d'architecture distribuée : deux micro-services applicatifs indépendants avec framework (**Java 21 / Spring Boot 3.4**), migrations SQL automatisées (**Flyway**), interface réactive typée (**React 19 + TypeScript strict**), 3 images Docker versionnées et analyse de sécurité OWASP Top 10.

**Réalisations :**
- Création du micro-service **`services/auth-service` (`:8091`)** : Spring Data JPA, migrations Flyway (`studentgo_auth`), hachage **BCrypt**, jetons Bearer 256 bits hachés **SHA-256**, validation TVA belge à 10 chiffres, profils étudiants/entreprises et point de terminaison inter-services `GET /api/auth/admin/verify` (7 tests JUnit 5).
- Création du micro-service **`services/jobs-service` (`:8092`)** : Spring Data JPA, migrations Flyway (`V1`–`V3` sur `studentgo_jobs`), moteur anti-fraude côté serveur, candidatures, alertes et client HTTP `AuthServiceClient` vérifiant les jetons admin auprès de `auth-service` (14 tests JUnit 5).
- Refonte de l'interface en **`frontend/` (React 19 + TypeScript strict + Vite 6 + Vitest)** : portails Étudiant, Entreprise et Super Admin dédié (4 KPI + 4 onglets temps réel), responsive complet (desktop, demi-écran, mobile).
- Conteneurisation multi-étapes non-root des **3 images Docker versionnées** (`studentgo-web`, `studentgo-auth`, `studentgo-jobs`), orchestration `docker-compose.yml` avec volume persistant `db_data`, workflow GitHub Actions + `release-please`, licence **MIT**, [`CAHIER_DES_CHARGES.md`](./CAHIER_DES_CHARGES.md) et [`SECURITY_ANALYSIS.md`](./SECURITY_ANALYSIS.md).

---

## 🗓️ Semaine 10 — Publication GHCR, Déploiement Cloud AWS EC2 & Release `v1.1.0`

- Publication automatisée des **3 images Docker versionnées** (`v1.0.0` puis `v1.1.0`) sur **GitHub Container Registry (GHCR)** via `release-please`.
- Mise en production en ligne sur **AWS EC2 (`eu-north-1`)** avec `docker-compose.yml` (4 conteneurs sains : `frontend`, `auth-service`, `jobs-service` et `mariadb` sur volume persistant `db_data`) et déploiement continu par clés SSH via GitHub Actions Secrets.
- Ajout d'un écran d'avertissement pédagogique trilingue (`FR` / `NL` / `EN`) avant l'accès au site de démonstration (`v1.1.0`).
- Activation du **HTTPS automatique (Caddy 2 + Let's Encrypt)** sur AWS EC2 (`https://studentgo.16.171.182.89.sslip.io`) avec redirection permanente HTTP → HTTPS et ouverture du port `443` dans le Security Group EC2.
- Retrait volontaire de l'estimateur de trajet campus (et du filtre trajet associé) afin de ne conserver que des fonctionnalités 100 % vérifiées sans estimation heuristique ; accès direct au **Calculateur Dimona 650h** dans la barre de navigation.
