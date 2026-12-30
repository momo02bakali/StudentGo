# Cahier des Charges & Plan d'Implémentation — StudentGo.be

**Unité d'Enseignement :** Projet d'intégration de développement (`7534 35 U32 D2`) — EAFC Namur-Cadets  
**Chargé de cours :** Yolan Fery  
**Licence :** MIT ([`LICENSE`](../LICENSE))

---

## 1. Contexte & Objectifs Métier

En Belgique, le travail étudiant est encadré par le **contingent légal Dimona de 650 heures par an** à cotisation de solidarité réduite (**2,71 %** contre **13,07 %** pour un salarié ordinaire) ainsi que par un barème salarial minimum légal. Les étudiants recherchent des missions fiables selon la ville, le secteur et les exigences linguistiques (FR / NL / EN).

**StudentGo.be** répond à ces besoins via une plateforme web distribuée à trois acteurs :
1. **Étudiants :** recherche multicritères, favoris, candidature rapide avec CV, alertes e-mail et calculateur Dimona 650h.
2. **Entreprises :** création de compte vérifié par numéro **TVA / BCE belge (10 chiffres)** et soumission d'offres soumises à modération anti-fraude.
3. **Super Administrateurs :** console dédiée permettant la modération des offres, la gestion des profils Entreprises et Étudiants (réinitialisation sécurisée BCrypt, suppression) et le suivi des candidatures.

---

## 2. Périmètre Fonctionnel (User Stories)

| ID | Acteur | User Story | Critère d'acceptation |
| :--- | :--- | :--- | :--- |
| `US-01` | Étudiant | Rechercher et filtrer les jobs approuvés par mot-clé, villes universitaires (simple ou multi-sélection), secteur et langues parlées (`FR` / `NL` / `EN`). | Seules les offres `status = 'approved'` sont visibles publiquement ; tri par date (plus récentes / plus anciennes) et par salaire (croissant / décroissant). |
| `US-02` | Étudiant | Calculer mon solde d'heures Dimona 650h et mon économie ONSS estimée. | Alerte visuelle automatique au-delà de 650h ; calcul instantané de l'économie (13,07 % vs 2,71 %). |
| `US-03` | Étudiant | Postuler à une offre existante et créer une alerte e-mail. | Vérification serveur de l'existence de l'offre (`404` sinon) et validation stricte de l'e-mail (`400` sinon). |
| `US-04` | Étudiant / Entreprise | Créer un compte et m'authentifier dans un espace isolé. | Tables SQL séparées (`students` vs `enterprises`), mots de passe hachés BCrypt, validation TVA belge à 10 chiffres. |
| `US-05` | Entreprise | Soumettre une nouvelle offre étudiant. | Contrôle serveur du salaire minimum belge (`>= 10,00 €/h`), calcul automatique du `scamScore` et mise en file `pending_moderation`. |
| `US-06` | Administrateur | Modérer les offres et administrer les comptes Étudiants & Entreprises. | Authentification Bearer 256 bits (`SHA-256` en base), console dédiée à 4 onglets temps réel, approbation/édition/suppression et réinitialisation MDP BCrypt. |

---

## 3. Justification des Choix Techniques

| Couche | Technologie choisie | Alternatives envisagées | Justification technique & pédagogique |
| :--- | :--- | :--- | :--- |
| **Couche Applicative (2 micro-services)** | **Java 21 + Spring Boot 3.4** (`auth-service` & `jobs-service`) | PHP procédural, Node/Express | Typage fort (Java Records), injection de dépendances, validation déclarative Jakarta (`@Valid`), intégration native de **Flyway** et **Spring Data JPA**, tests **JUnit 5 + MockMvc** industriels. |
| **Décomposition Micro-Services** | **2 services REST indépendants** (`:8091` Auth, `:8092` Jobs) | Monolithe unique | Séparation stricte des domaines et des bases (`studentgo_auth` vs `studentgo_jobs`). `jobs-service` valide les jetons admin via un appel HTTP `RestClient` vers `auth-service` (`/api/auth/admin/verify`), permettant l'exécution sur **2 machines distantes**. |
| **Base de Données & Migrations (`AA n°2`)** | **SQL (MariaDB 10.11 / PostgreSQL)** + **Spring Data JPA** + **Flyway** | SQL manuel sans ORM, MongoDB | Modèle relationnel intègre (clés étrangères, contraintes `UNIQUE` et `CHECK wage >= 10.00`). Grâce à JPA/Hibernate + pilotes JDBC MariaDB/PostgreSQL/H2, le SGBD peut être remplacé **uniquement par configuration** (`AUTH_DB_URL` / `JOBS_DB_URL`) sans modifier le code Java. |
| **Couche d'Interface** | **React 19 + TypeScript (strict) + Vite 6** | HTML/JS vanilla, Angular | Composants déclaratifs réutilisables, typage statique strict (`noImplicitAny`), échappement anti-XSS natif de JSX, compilation rapide et tests unitaires **Vitest**. |
| **Conteneurisation & CI/CD** | **3 images Docker versionnées** + **Docker Compose** + **GitHub Actions & Release-Please** | Déploiement FTP/XAMPP manuel | Conteneurs applicatifs *stateless* et non-root (`eclipse-temurin:21.0.6_7-jre-alpine`, `nginx:1.27.4-alpine`), volume persistant `db_data` pour MariaDB, versionnement sémantique automatisé et publication sur GitHub Container Registry (GHCR) / Docker Hub. |

---

## 4. Plan d'Implémentation Agile (Tranches Verticales)

1. **Itération 1 — Fondations & Gouvernance :** Définition du contrat d'architecture, licence MIT, séparation des schémas SQL et configuration par variables d'environnement (`.env.example`).
2. **Itération 2 — Micro-service `auth-service` (`:8091`) :** Migrations Flyway (`V1__init_auth_schema.sql`), entités JPA (`Student`, `Enterprise`, `Admin`, `AdminSession`), hachage BCrypt, jetons Bearer SHA-256, validation TVA belge et tests JUnit 5.
3. **Itération 3 — Micro-service `jobs-service` (`:8092`) :** Migrations Flyway (`V1`–`V3`), CRUD offres, moteur anti-fraude, candidatures, alertes, client HTTP inter-services `AuthServiceClient` et tests JUnit 5.
4. **Itération 4 — Interface `frontend` React + TypeScript :** Portail Étudiant (filtres, favoris, calculateur Dimona 650h), Portail Entreprise, Console Super Admin dédiée, design responsive (desktop, demi-écran, mobile) et tests Vitest.
5. **Itération 5 — Conteneurisation, Sécurité & CI/CD :** 3 `Dockerfile` multi-étapes épinglés, `docker-compose.yml`, workflow GitHub Actions + `release-please` et audit de sécurité OWASP.
