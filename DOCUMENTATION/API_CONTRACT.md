# Contrat d'API REST Inter-Services — StudentGo.be

Les trois composants (`frontend`, `auth-service`, `jobs-service`) communiquent exclusivement en HTTP/JSON et peuvent être déployés sur des machines distinctes.

- **En-tête d'authentification Admin :** `Authorization: Bearer <64-hex-token>`
- **Format d'erreur uniforme :** `{ "error": "Message explicite" }` (aucune trace de pile exposée)

---

## 1. Micro-service `auth-service` (`http://<host>:8091/api/auth`)

| Méthode | Route | Accès | Description | Codes HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/health` | Public | Santé du service et connexion SQL | `200`, `500` |
| `POST` | `/api/auth/students/register` | Public | Création d'un compte étudiant (BCrypt) | `201`, `400`, `409` |
| `POST` | `/api/auth/students/login` | Public | Connexion étudiant (`students` uniquement, limité à 10 req/min/IP) | `200`, `400`, `401`, `429` |
| `POST` | `/api/auth/enterprises/register` | Public | Création d'un compte entreprise (validation TVA belge 10 chiffres) | `201`, `400`, `409` |
| `POST` | `/api/auth/enterprises/login` | Public | Connexion entreprise (`enterprises` uniquement, limité à 10 req/min/IP) | `200`, `400`, `401`, `429` |
| `GET` | `/api/auth/account/me` | Utilisateur | Profil du compte Étudiant ou Entreprise connecté (jeton Bearer) | `200`, `401` |
| `POST` | `/api/auth/account/logout` | Utilisateur | Révoque immédiatement la session Bearer utilisateur | `200` |
| `PUT` | `/api/auth/account/profile` | Utilisateur | Modifie le profil et le CV PDF par défaut enregistré (`students.cv_filename`) | `200`, `400`, `401` |
| `POST` | `/api/auth/account/change-password` | Utilisateur | Change le mot de passe après vérification BCrypt du mot de passe actuel | `200`, `400`, `401` |
| `DELETE` | `/api/auth/account` | Utilisateur | Supprime définitivement son propre compte après vérification BCrypt | `200`, `400`, `401` |
| `POST` | `/api/auth/admin/login` | Public | Authentification Super Admin -> émet un jeton Bearer 256 bits (limité à 10 req/min/IP) | `200`, `400`, `401`, `429` |
| `POST` | `/api/auth/admin/logout` | Admin | Révoque immédiatement la session Bearer | `200` |
| `GET` | `/api/auth/admin/me` | Admin | Profil de l'administrateur courant | `200`, `401` |
| `GET` | `/api/auth/admin/verify` | Inter-service | Vérification de jeton appelée en HTTP par `jobs-service` | `200`, `401` |
| `GET` | `/api/auth/admin/students` | Admin | Liste des profils étudiants (`passwordStatus: "bcrypt_protected"`) | `200`, `401` |
| `GET` | `/api/auth/admin/enterprises` | Admin | Liste des profils entreprises (`passwordStatus: "bcrypt_protected"`) | `200`, `401` |
| `POST` | `/api/auth/admin/reset-password` | Admin | Réinitialisation BCrypt du mot de passe d'un compte | `200`, `400`, `401`, `404` |
| `DELETE` | `/api/auth/admin/accounts/{type}/{id}` | Admin | Suppression d'un compte (`student` ou `enterprise`) | `200`, `400`, `401`, `404` |

---

## 2. Micro-service `jobs-service` (`http://<host>:8092/api/jobs`)

| Méthode | Route | Accès | Description | Codes HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/jobs/health` | Public | Santé du service et connexion SQL | `200`, `500` |
| `GET` | `/api/jobs` | Public | Liste des offres approuvées (`status = 'approved'`) | `200` |
| `POST` | `/api/jobs/submit` | Public | Soumission entreprise -> validation salaire `>= 10 €/h`, scoring anti-scam, `pending_moderation` | `201`, `400` |
| `POST` | `/api/jobs/{jobId}/apply` | Public | Candidature étudiant (vérifie l'existence de `jobId`) | `201`, `400`, `404` |
| `POST` | `/api/jobs/alerts` | Public | Abonnement aux alertes e-mail | `201`, `400` |
| `POST` | `/api/jobs/contact` | Public | Envoi d'un message depuis la page Contact (persisté en SQL) | `201`, `400` |
| `GET` | `/api/jobs/admin/all` | Admin | Liste complète des offres (approuvées + en attente) | `200`, `401` |
| `GET` | `/api/jobs/admin/applications` | Admin | Liste des candidatures reçues | `200`, `401` |
| `GET` | `/api/jobs/admin/contacts` | Admin | Liste des messages de contact reçus | `200`, `401` |
| `DELETE` | `/api/jobs/admin/contacts/{id}` | Admin | Suppression d'un message de contact | `200`, `401`, `404` |
| `GET` | `/api/jobs/admin/alerts` | Admin | Liste des abonnements aux alertes e-mail | `200`, `401` |
| `DELETE` | `/api/jobs/admin/alerts/{id}` | Admin | Suppression d'une alerte e-mail | `200`, `401`, `404` |
| `POST` | `/api/jobs/admin` | Admin | Publication directe d'une offre par l'administrateur | `201`, `400`, `401` |
| `PUT` | `/api/jobs/admin/{id}` | Admin | Modification / approbation d'une offre | `200`, `400`, `401`, `404` |
| `DELETE` | `/api/jobs/admin/{id}` | Admin | Suppression définitive d'une offre | `200`, `401`, `404` |
