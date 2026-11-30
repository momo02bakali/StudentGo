# Guide de Défense Orale — StudentGo.be

Scénario structuré en 6 étapes (10–15 minutes) pour présenter l'intégration verticale complète devant le jury.

---

## 1. Présentation Métier & Cahier des Charges (2 min)
- Présenter le problème belge : contingent **Dimona 650h** (cotisation ONSS 2,71 % vs 13,07 %), mobilité campus (SNCB/STIB/TEC/De Lijn) et lutte contre les offres frauduleuses.
- Montrer [`DOCUMENTATION/CAHIER_DES_CHARGES.md`](./CAHIER_DES_CHARGES.md) et la justification des choix techniques.

## 2. Démonstration Live de l'Interface React (`frontend`) (3 min)
- Montrer la recherche d'offres, les filtres intelligents, le tri et l'adaptation responsive (plein écran, demi-écran, mobile).
- Tester le **Calculateur Dimona 650h** et le **Calculateur de Trajet Campus**.
- Basculer vers **Espace Entreprise**, publier une offre test et montrer qu'elle n'apparaît **pas** encore publiquement (`pending_moderation`).

## 3. Console Super Admin & Communication Inter-Services (3 min)
- Déverrouiller la console (`Ctrl + Shift + A` -> compte `hades`).
- Montrer la barre dédiée **SUPER ADMIN** et les **4 onglets temps réel** :
  1. **Offres / Jobs :** approuver l'offre entreprise qui vient d'être soumise (`jobs-service` vérifie le jeton admin en appelant `GET /api/auth/admin/verify` sur `auth-service` !).
  2. **Entreprises** & **Étudiants :** afficher les profils issus de `auth-service` (`passwordStatus: BCrypt`), tester la réinitialisation de mot de passe.
  3. **Candidatures :** afficher les candidatures enregistrées dans `jobs-service`.

## 4. Base de Données, Flyway & Indépendance SGBD (`AA n°2`) (2 min)
- Ouvrir phpMyAdmin (`http://localhost/phpmyadmin/`) et montrer les deux schémas isolés :
  - `studentgo_auth` (`flyway_schema_history`, `students`, `enterprises`, `admins`, `admin_sessions`)
  - `studentgo_jobs` (`flyway_schema_history`, `jobs`, `applications`, `alerts`)
- Expliquer comment `Spring Data JPA` + `AUTH_DB_URL` / `JOBS_DB_URL` permettent de basculer de MariaDB vers PostgreSQL (ou H2 en test) sans changer une ligne de code Java.

## 5. Qualité Logicielle, Tests & Sécurité (2 min)
- Lancer les suites de tests automatisées (`7` JUnit dans `auth-service`, `14` JUnit dans `jobs-service`, `4` Vitest dans `frontend`).
- Résumer [`DOCUMENTATION/SECURITY_ANALYSIS.md`](./SECURITY_ANALYSIS.md) : BCrypt, jetons Bearer hachés SHA-256, requêtes JPA paramétrées, validation Jakarta `@Valid`, en-têtes HTTP et zéro secret dans Git.

## 6. Docker, Release-Please & Déploiement Cloud (2 min)
- Montrer les **3 `Dockerfile` multi-étapes** versionnés, [`docker-compose.yml`](../docker-compose.yml) (volume `db_data`) et [`.github/workflows/release.yml`](../.github/workflows/release.yml).
