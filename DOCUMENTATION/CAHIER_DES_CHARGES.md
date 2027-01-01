# Cahier des Charges & Plan d'Implémentation — StudentGo.be

**Unité d'Enseignement :** Projet d'intégration de développement (`7534 35 U32 D2`) — EAFC Namur-Cadets  
**Chargé de cours :** Yolan Fery  
**Licence :** MIT ([`LICENSE`](../LICENSE))

---

## 1. Contexte & Objectifs Métier

En Belgique, le travail étudiant est encadré par le **contingent légal Dimona de 650 heures par an** à cotisation de solidarité réduite (**2,71 %** contre **13,07 %** pour un salarié ordinaire), un âge minimum légal (**15 ans**) ainsi qu'un barème salarial minimum légal. Les étudiants recherchent des missions fiables selon la ville universitaire, le secteur et les langues parlées (FR / NL / EN).

**StudentGo.be** répond à ces besoins via un site web distribué à trois acteurs :
1. **Étudiants :** recherche multicritères, favoris, profil personnel avec date de naissance et CV PDF par défaut, candidature rapide pré-remplie, alertes e-mail, formulaire de contact et calculateur Dimona 650h.
2. **Entreprises :** création de compte vérifié par numéro **TVA / BCE belge (10 chiffres)** avec coordonnées de contact (responsable, téléphone, ville, site web), soumission d'offres pré-remplies soumises à modération anti-fraude.
3. **Super Administrateurs :** console dédiée temps réel à **6 onglets** permettant la modération des offres, la gestion des comptes Entreprises et Étudiants (réinitialisation sécurisée BCrypt, suppression), ainsi que le suivi des candidatures, des messages de contact et des alertes e-mail.

---

## 2. Périmètre Fonctionnel (User Stories)

| ID | Acteur | User Story | Critère d'acceptation |
| :--- | :--- | :--- | :--- |
| `US-01` | Étudiant | Rechercher et filtrer les jobs approuvés par mot-clé, villes universitaires belges (simple ou multi-sélection), secteur et langues parlées (`FR` / `NL` / `EN`). | Seules les offres `status = 'approved'` sont visibles publiquement ; tri par date (plus récentes / plus anciennes) et par salaire (croissant / décroissant). |
| `US-02` | Étudiant | Calculer mon solde d'heures Dimona 650h et mon économie ONSS estimée. | Alerte visuelle automatique au-delà de 650h ; calcul instantané de l'économie (13,07 % vs 2,71 %) ; pré-remplissage depuis le profil connecté. |
| `US-03` | Étudiant | Postuler rapidement à une offre existante, créer une alerte e-mail et contacter l'équipe StudentGo. | Vérification serveur de l'existence de l'offre (`404` sinon), pré-remplissage automatique du profil et du CV par défaut pour l'étudiant connecté, persistance SQL des candidatures, alertes et messages de contact. |
| `US-04` | Étudiant / Entreprise | Créer un compte et m'authentifier dans un espace isolé avec mes informations clés. | Tables SQL séparées (`students` vs `enterprises`), mots de passe hachés BCrypt, contrôle serveur de l'âge légal belge (`>= 15 ans`), validation TVA belge à 10 chiffres, limitation anti-brute-force par IP (`429`). |
| `US-05` | Étudiant / Entreprise | Gérer mes paramètres de compte (profil, CV PDF par défaut, coordonnées entreprise, mot de passe, suppression du compte). | Authentification par jeton Bearer 256 bits (`user_sessions`, empreinte SHA-256), vérification BCrypt du mot de passe actuel pour le changement de mot de passe ou la suppression définitive (RGPD Art. 17). |
| `US-06` | Entreprise | Soumettre une nouvelle offre étudiant pré-remplie avec mes coordonnées. | Contrôle serveur du salaire minimum belge (`>= 10,00 €/h`), calcul automatique du `scamScore` et mise en file `pending_moderation`. |
| `US-07` | Administrateur | Modérer les offres et administrer comptes, candidatures, messages et alertes. | Authentification Bearer 256 bits (`SHA-256` en base), console dédiée à **6 onglets** temps réel (Offres, Entreprises, Étudiants, Candidatures, Messages, Alertes), approbation/édition/suppression et réinitialisation MDP BCrypt. |

---

## 3. Justification des Choix Techniques

| Couche | Technologie choisie | Alternatives envisagées | Justification technique & pédagogique |
| :--- | :--- | :--- | :--- |
| **Couche Applicative (2 micro-services)** | **Java 21 + Spring Boot 3.4.5** (`auth-service` & `jobs-service`) | PHP procédural, Node/Express | Typage fort (Java Records), injection de dépendances, validation déclarative Jakarta (`@Valid`), intégration native de **Flyway** et **Spring Data JPA**, tests **JUnit 5 + MockMvc** (30 tests backend). |
| **Décomposition Micro-Services** | **2 services REST indépendants** (`:8091` Auth, `:8092` Jobs) | Monolithe unique | Séparation stricte des domaines et des bases (`studentgo_auth` vs `studentgo_jobs`). `jobs-service` valide les jetons admin via un appel HTTP `RestClient` vers `auth-service` (`/api/auth/admin/verify`), permettant l'exécution sur **2 machines distantes**. |
| **Base de Données & Migrations (`AA n°2`)** | **SQL (MariaDB 10.11 / PostgreSQL)** + **Spring Data JPA** + **Flyway** | SQL manuel sans ORM, MongoDB | Modèle relationnel intègre (clés étrangères, contraintes `UNIQUE` et `CHECK wage >= 10.00`). Migrations versionnées (`V1`–`V3` dans `auth-service` avec profil PostgreSQL `migration-postgres/`, `V1`–`V4` ANSI SQL dans `jobs-service`) et `ddl-auto=validate`. Changement de SGBD par simple configuration (`AUTH_DB_URL`, `JOBS_DB_URL`, `SPRING_PROFILES_ACTIVE=postgres`) sans modifier le code Java. |
| **Couche d'Interface** | **React 19 + TypeScript (strict) + Vite 6** | HTML/JS vanilla, Angular | Composants modulaires typés (`components/modals/`), échappement anti-XSS natif de JSX, interface trilingue FR/NL/EN, sémantique HTML5/ARIA, compilation rapide et **8 tests unitaires Vitest**. |
| **Conteneurisation, HTTPS & CI/CD** | **3 images Docker versionnées** + **Docker Compose** + **Caddy 2 HTTPS** + **GitHub Actions & Release-Please** | Déploiement FTP/XAMPP manuel | Conteneurs applicatifs *stateless* et non-root (`eclipse-temurin:21.0.6_7-jre-alpine`, `nginx:1.27.4-alpine`), volume persistant `db_data` pour MariaDB, sauvegardes automatisées (`cronie`), versionnement sémantique publié sur **GHCR** et déployé automatiquement par SSH sur **AWS EC2**. |

---

## 4. Plan d'Implémentation Agile (Tranches Verticales)

1. **Itération 1 — Fondations & Gouvernance :** Définition du cahier des charges, licence MIT, séparation des schémas SQL et configuration par variables d'environnement (`.env.example`).
2. **Itération 2 — Micro-service `auth-service` (`:8091`) :** Migrations Flyway (`V1`–`V3` + miroir PostgreSQL), entités JPA (`Student`, `Enterprise`, `Admin`, `AdminSession`, `UserSessionEntity`), hachage BCrypt, jetons Bearer SHA-256, validation TVA belge & âge légal (`>= 15 ans`), limitation de débit par IP (`429`) et 15 tests JUnit 5.
3. **Itération 3 — Micro-service `jobs-service` (`:8092`) :** Migrations Flyway (`V1`–`V4`), CRUD offres, moteur anti-fraude, candidatures, alertes, messages de contact persistés en SQL, client HTTP inter-services `AuthServiceClient` et 15 tests JUnit 5.
4. **Itération 4 — Interface `frontend` React + TypeScript :** Portail Étudiant (filtres multi-villes & multi-langues, favoris, calculateur Dimona 650h, candidature rapide pré-remplie), Portail Entreprise, modale Paramètres du compte, Console Super Admin à 6 onglets, sémantique/accessibilité, traductions FR/NL/EN et 8 tests Vitest.
5. **Itération 5 — Conteneurisation, Sécurité & CI/CD :** 3 `Dockerfile` multi-étapes épinglés, `docker-compose.yml`, workflow GitHub Actions + `release-please` publiant sur GHCR, déploiement SSH sur AWS EC2 derrière Caddy 2 (TLS Let's Encrypt), audit OWASP Top 10 et sauvegardes MariaDB quotidiennes (`docker/backup-db.sh`).

---

## 5. Développements Futurs & Perspectives d'Évolution

Afin de prolonger StudentGo.be vers une mise en production à grande échelle, les évolutions suivantes ont été identifiées :

1. **Stockage objet sécurisé des CV PDF :** Remplacer la référence nominale du CV par un téléversement vers un bucket S3 privé chiffré (SSE-S3), assorti d'une analyse antivirus (ClamAV) et de liens de téléchargement pré-signés à courte durée de vie.
2. **Notifications e-mail transactionnelles :** Connecter un relais SMTP / Amazon SES à `jobs-service` pour envoyer automatiquement les alertes d'offres correspondantes, les confirmations de candidature et les réponses aux messages de contact.
3. **Limitation de débit distribuée (Redis) :** Externaliser l'état du `LoginRateLimiter` dans Redis afin de partager les compteurs anti-brute-force si plusieurs réplicas d'`auth-service` sont déployés derrière un répartiteur de charge.
4. **Intégration officielle Student@work / eID :** Offrir une authentification via **itsme / CSAM** pour synchroniser en temps réel le contingent Dimona 650h officiel directement auprès de l'ONSS.
5. **Suivi des candidatures côté Étudiant & Messagerie :** Permettre aux étudiants de suivre l'état de leurs candidatures (reçue, en revue, acceptée) et aux entreprises vérifiées de consulter et répondre directement depuis leur portail.
