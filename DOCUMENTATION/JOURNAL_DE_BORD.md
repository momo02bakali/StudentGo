# Journal de bord - Projet StudentGo.be

**Unité d'enseignement :** Projet d'intégration de développement (`7534 35 U32 D2`)  
**Section :** Bachelier en informatique de gestion, EAFC Namur-Cadets  
**Chargé de cours :** M. Yolan FERY  
**Année académique :** 2026-2027  
**Rythme :** deux séances par semaine, le mardi en autonomie (recherche et développement) et le jeudi en cours (intégration)  
**Période couverte :** septembre 2026 au 1er janvier 2027

---

## Semaine 1 : analyse et cahier des charges (AA n°1)

**Mardi 22 septembre (3h, autonomie).** J'ai défini le sujet et regardé de près le marché des jobs étudiants en Belgique : le contingent Dimona de 650 heures par an (cotisation ONSS réduite à 2,71 %), le bilinguisme FR/NL et la proximité des campus (UNamur, ULB, UCLouvain, ULiège, KU Leuven, UGent). J'ai ensuite écrit une première version du cahier des charges fonctionnel, avec un portail Étudiant et un portail Entreprise.

**Jeudi 24 septembre (4h, cours).** Lecture de la grille d'évaluation du cours, puis mise en place du dépôt : linter (`.oxlintrc.json`), `.gitignore`, structure de base, icônes et premier schéma SQL. J'ai aussi validé mes choix techniques par rapport aux critères d'architecture multi-tiers et micro-services.

---

## Semaine 2 : maquette de l'interface et présentation du concept

**Mardi 29 septembre (3h, autonomie).** Création d'un jeu de données de démonstration réaliste (`mockJobs.js`) couvrant 8 secteurs en Belgique : Horeca, Retail, Office/Admin, Event, Tutoring, Logistics, Tech et Healthcare. J'ai aussi construit la barre de navigation, la section Hero avec la recherche multicritères et les cartes d'offres.

**Jeudi 1er octobre (3h30, cours).** Finalisation du PowerPoint de présentation (`presentation/StudentB_Go.pptx`) sur le cahier des charges et l'architecture. J'ai ensuite codé le calculateur de contingent Dimona 650h, qui donne le solde d'heures restantes et l'économie de cotisations ONSS par rapport au taux classique de 13,07 %.

---

## Semaine 3 : architecture multi-tiers, micro-services et base MySQL (AA n°1 et n°2)

**Mardi 6 octobre (3h30, autonomie).** Je me suis occupé de la couche métier. Les utilitaires `formatters.js` et `validators.js` gèrent la normalisation des villes belges, la validation du numéro de TVA/BCE (`BE 0123.456.789`), le salaire minimum légal (10,00 €/h ou plus) et la détection de mots-clés d'arnaques (`detectScamKeywords`). J'ai aussi créé 7 services indépendants : `AuthService`, `JobService`, `UserService`, `ApplicationService`, `AlertService`, `IngestionService` et `ModerationService`.

**Jeudi 8 octobre (4h, cours).** Mise en place de la base MySQL sous XAMPP (phpMyAdmin). Le schéma `dbSchema_mysql.sql` contient les clés primaires, des index (`idx_jobs_city`, `idx_jobs_sector`, `idx_jobs_wage`) et une contrainte `CHECK (wage >= 10.00)`. J'ai écrit une couche Repository (`JobRepository.js`, `MySQLJobRepository.js`, `FavoriteRepository.js`, `AlertRepository.js`, `UserRepository.js`) pour pouvoir changer de base sans toucher au reste de l'application (AA n°2). J'ai terminé par 15 tests unitaires et d'intégration dans `tests/unit_tests.test.js`.

---

## Semaine 4 : dossier technique, identité visuelle et console admin

**Mardi 13 octobre (3h, autonomie).** Ajout des logos (`logo.png`, `logo-white.png`, `favicon.png`) et développement du calculateur de trajet campus, qui estime les temps de transport (SNCB, STIB, TEC, De Lijn) depuis 6 pôles universitaires belges.

**Jeudi 15 octobre (4h, cours).** Rédaction du dossier technique (`DOCUMENTATION/TECHNICAL_DOSSIER.md`) avec les schémas d'architecture. J'ai aussi créé la barre Super Admin, qui permet de modifier directement les annonces.

---

## Semaine 5 : tableau de bord de modération et ingestion

**Mardi 20 octobre (3h, autonomie).** Écriture du script d'ingestion `scrapers/import_jobs.js`. Il calcule une empreinte SHA-256 par offre (titre, employeur et ville) pour éviter les doublons. Les annonces suspectes (`crypto`, `avance de frais`, `telegram`) sont envoyées dans la file de modération (`pending_moderation`).

**Jeudi 22 octobre (3h30, cours).** Console de modération admin : filtres par statut (Tous, En attente, Approuvés), approbation ou rejet en un clic, et lancement de l'ingestion depuis l'interface. Ajout des statistiques.

---

## Semaine 6 : portail entreprise et traductions FR / NL / EN

**Mardi 27 octobre (3h, autonomie).** Complétion du dictionnaire `translations.js` en français, néerlandais et anglais pour tous les composants, formulaires et messages d'état.

**Jeudi 29 octobre (3h30, cours).** Création de l'espace Entreprise : formulaire de publication d'une offre Dimona 650h, onglet des candidats reçus avec leur contingent d'heures restant, et les deux formules de recrutement (Offre Découverte gratuite et Offre Vedette Campus).

---

## Semaine 7 : modales CRUD et conformité RGPD

**Mardi 3 novembre (3h30, autonomie).** Éditeur permettant à l'admin de créer, modifier ou supprimer n'importe quelle offre. J'ai aussi ajouté le formulaire de candidature rapide, avec dépôt de CV ou d'attestation Student@work, dans la fenêtre de détail d'une offre.

**Jeudi 5 novembre (3h30, cours).** Partie légale : modale à trois onglets (mentions légales BCE, politique RGPD et vie privée selon l'APD, CGU et cadre Dimona 650h) et bannière de cookies qui retient le choix (`Accepter tout` ou `Essentiels seuls`). J'ai ensuite étudié et repris l'architecture CI/CD vue au cours : `Dockerfile` Nginx Alpine, `docker-compose.yml`, `PROVIDERS.md` et le workflow `.github/workflows/release.yml` (release-please, Docker Hub, déploiement SSH).

---

## Semaine 8 : sécurisation PHP/MySQL, restructuration et déploiement (AA n°2 et n°3)

**Mardi 10 novembre (3h30, autonomie).** J'ai étendu l'API PHP (`api/index.php`) et la base `studentgo_db` avec les tables `admins`, `admin_sessions` et `applications`. L'authentification admin passe maintenant par le serveur : mots de passe hachés en Bcrypt (`password_verify`) et jetons de session Bearer hachés en SHA-256, donc plus aucun mot de passe en dur côté client. J'ai aussi terminé le workflow `release.yml` : une étape `test` (15 tests unitaires, puis conteneur Docker sur le port 8080 vérifié avec `curl` et `grep "<h1"`), suivie d'une étape `release` vers Docker Hub et le serveur Ubuntu en SSH.

**Jeudi 12 novembre (4h, cours).** Restructuration du projet avec une arborescence web standard :
- `/css/style.css` (thème clair)
- `/images/` (logos et icônes)
- `/js/` (`main.js` et les dossiers `data/`, `utils/`, `repositories/`, `services/`)
- `/pages/` (`about.html`, `contact.html`)
- `/api/` (`index.php` et `dbSchema_mysql.sql`, 6 tables)
- `index.html` comme point d'entrée

J'ai supprimé les fichiers inutiles et synchronisé le tout avec `C:\xampp\htdocs\studentgo\`. Résultat final : 15 tests sur 15 réussis (`npm test`) et aucune erreur au linter (`npm run lint`).

---

## Semaine 9 : micro-services Spring Boot 3.4, React 19 / TypeScript, Flyway et CI/CD (v3.0)

Objectif : coller aux consignes d'architecture distribuée, c'est-à-dire deux micro-services applicatifs indépendants avec un framework (Java 21 et Spring Boot 3.4), des migrations SQL automatiques (Flyway), une interface React 19 en TypeScript strict, trois images Docker versionnées et une analyse de sécurité OWASP Top 10.

- **`services/auth-service` (port 8091)** : Spring Data JPA, migrations Flyway (`studentgo_auth`), BCrypt, jetons Bearer 256 bits hachés en SHA-256, validation de la TVA belge à 10 chiffres, profils étudiants et entreprises, et un endpoint inter-services `GET /api/auth/admin/verify`. 7 tests JUnit 5.
- **`services/jobs-service` (port 8092)** : Spring Data JPA, migrations Flyway (`V1` à `V3` sur `studentgo_jobs`), détection de fraude côté serveur, candidatures, alertes, et un client HTTP `AuthServiceClient` qui vérifie les jetons admin auprès d'`auth-service`. 14 tests JUnit 5.
- **`frontend/`** (React 19, TypeScript strict, Vite 6, Vitest) : portails Étudiant, Entreprise et Super Admin (4 indicateurs et 4 onglets en temps réel), responsive sur desktop, demi-écran et mobile.
- **Conteneurs** : 3 images Docker multi-étapes en utilisateur non-root (`studentgo-web`, `studentgo-auth`, `studentgo-jobs`), `docker-compose.yml` avec le volume persistant `db_data`, workflow GitHub Actions avec release-please, licence MIT, [`CAHIER_DES_CHARGES.md`](./CAHIER_DES_CHARGES.md) et [`SECURITY_ANALYSIS.md`](./SECURITY_ANALYSIS.md).

---

## Semaine 10 : publication sur GHCR, déploiement AWS EC2 et release v1.1.0

- Les 3 images (`v1.0.0` puis `v1.1.0`) sont publiées automatiquement sur GitHub Container Registry via release-please.
- Mise en ligne sur AWS EC2 (`eu-north-1`) avec `docker-compose.yml` : 4 conteneurs (`frontend`, `auth-service`, `jobs-service`, `mariadb` sur le volume `db_data`). Le déploiement continu passe par SSH, avec les clés stockées dans les secrets GitHub Actions.
- Ajout d'un écran d'avertissement pédagogique en FR, NL et EN avant l'accès au site de démonstration (`v1.1.0`).
- HTTPS automatique avec Caddy 2 et Let's Encrypt sur `https://studentgo.16.171.182.89.sslip.io`, avec redirection HTTP vers HTTPS et ouverture du port 443 dans le Security Group.
- J'ai retiré l'estimateur de trajet campus et son filtre : je préfère ne garder que des fonctionnalités vérifiées, sans estimation approximative. Le calculateur Dimona 650h est maintenant accessible directement dans la barre de navigation.

---

## Semaine 11 : retrait du calculateur de trajet, nouveaux filtres et releases v1.2.0 / v1.3.0

**30 décembre 2026.** Deux nouvelles versions publiées via release-please.

- **v1.2.0** : suppression complète du planificateur de trajet et du filtre de trajet sur le tableau des offres.
- **v1.3.0** : filtre de langues à choix multiple, filtre par villes universitaires belges et quatre modes de tri. J'ai adapté les tests Vitest (domain.test.ts) et mis à jour la documentation (README, cahier des charges, analyse de sécurité) ainsi que l'URL HTTPS publique.

**31 décembre 2026.** Passe de sécurisation, nettoyage et qualité avant la prochaine release :

- **Limitation de débit sur les connexions (`auth-service`)** : ajout d'un limiteur par IP à fenêtre glissante (`LoginRateLimiter` + `LoginRateLimitInterceptor`, 10 tentatives / 60 s, HTTP `429` + `Retry-After`) avant le hachage BCrypt, avec 6 nouveaux tests JUnit 5 (13 tests au total dans `auth-service`).
- **Nettoyage et découpage frontend** : suppression du code mort lié à l'ancien calculateur de trajet (traductions, CSS, champs inutilisés), découpage de l'ancien `Modals.tsx` en 9 composants dédiés sous `components/modals/` avec fermeture via Échap, extraction de `Footer` et `CookieConsentBanner`, et passage à 8 tests Vitest sur `domain.ts`.
- **Accessibilité, SEO et sauvegardes** : lien d'évitement clavier, styles `:focus-visible`, attributs ARIA et balises Open Graph / meta description synchronisées avec la langue, ainsi que les scripts `docker/backup-db.sh` et `docker/restore-db.sh` pour automatiser les sauvegardes MariaDB sur EC2.

**1er janvier 2027.** Persistance complète du formulaire de contact et des alertes côté backend (`jobs-service`) :

- Ajout de la migration Flyway `V4__add_contact_messages.sql` (`contact_messages`), de l'endpoint public `POST /api/jobs/contact` et des routes admin `GET/DELETE /api/jobs/admin/contacts` et `GET/DELETE /api/jobs/admin/alerts`.
- Connexion de la page Contact à `jobs-service` et ajout des onglets **Messages** et **Alertes** dans la console Super Admin (15 tests JUnit dans `jobs-service`, 36 tests automatisés au total).
- Ajout des sessions Bearer utilisateur (`user_sessions`) et du CV PDF par défaut (`students.cv_filename`, migration Flyway `V2` dans `auth-service`), de la modale **Paramètres du compte** (`AccountSettingsModal` : profil, CV PDF, changement de mot de passe BCrypt, suppression définitive du compte), du pré-remplissage automatique des candidatures pour les étudiants connectés, du retrait de l'encadré Dimona répétitif sur les offres et de l'harmonisation des hauteurs de boutons dans la barre de navigation (14 tests JUnit dans `auth-service`, 37 tests automatisés au total).
- Ajout de la date de naissance étudiant (`students.birth_date`, contrôle légal belge `>= 15 ans`) et des informations essentielles entreprise (`contact_name`, `phone`, `city`, `website`, migration Flyway `V3` dans `auth-service`), avec pré-remplissage automatique dans le portail Entreprise et gestion complète dans les Paramètres et la console Super Admin (15 tests JUnit dans `auth-service`, 38 tests automatisés au total).
- Revue finale complète par rapport au cahier des consignes et à la grille d'évaluation : ajout de commentaires ciblés (Javadoc et TSDoc) sur les classes métier et sécurité clés, correction de la hiérarchie sémantique `<h1>` sur les portails Entreprise et Admin, traduction FR/NL/EN du bandeau cookies et des pages À propos / Contact, alignement des tags Docker par défaut et mise à jour complète du cahier des charges (incluant les développements futurs) et de l'analyse de sécurité (RGPD Art. 17).
