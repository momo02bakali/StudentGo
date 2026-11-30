# 💻 Guide des Commandes PowerShell — StudentGo.be

Ce fichier récapitule toutes les commandes PowerShell utiles pour synchroniser vos **2 PC avec GitHub** et pour lancer ou tester le projet devant le professeur.

---

## 🔄 1. Synchroniser vos 2 PC avec GitHub (`https://github.com/momo02bakali/StudentGo`)

### A. Commandes pour **ENVOYER** vos modifications vers GitHub (quand vous avez fini sur un PC)

Vous pouvez soit lancer le script automatique :
```powershell
.\git-push-upload.ps1 "feat: description de ma modification"
```

Soit taper les 3 commandes manuellement dans PowerShell :

| Commande PowerShell | Nom de l'action | Ce qu'elle fait |
| :--- | :--- | :--- |
| `git add .` | **1. Préparer les fichiers (Stage)** | Sélectionne tous les fichiers que vous avez créés ou modifiés dans le dossier. |
| `git commit -m "feat: mise a jour"` | **2. Valider la sauvegarde (Commit)** | Enregistre vos modifications avec un message descriptif (`feat:` déclenche aussi le CI/CD GitHub Actions). |
| `git push origin main` | **3. Envoyer sur GitHub (Push)** | Transfère vos modifications locales vers votre dépôt GitHub en ligne. |

---

### B. Commande pour **RECEVOIR** les modifications sur l'autre PC (avant de commencer à travailler)

Vous pouvez soit lancer le script automatique :
```powershell
.\git-pull-download.ps1
```

Soit taper la commande manuellement dans PowerShell :

| Commande PowerShell | Nom de l'action | Ce qu'elle fait |
| :--- | :--- | :--- |
| `git pull origin main` | **Télécharger depuis GitHub (Pull)** | Récupère toutes les dernières modifications envoyées depuis votre autre PC et met vos fichiers à jour. |
| `git status` | **Vérifier l'état des fichiers (Status)** | Affiche la liste des fichiers modifiés localement qui n'ont pas encore été envoyés sur GitHub. |

---

## 🚀 2. Commandes PowerShell pour Lancer & Tester le Projet (Démonstration Professeur)

| Commande PowerShell | Nom de l'action | Ce qu'elle fait |
| :--- | :--- | :--- |
| `cd services/auth-service; ./mvnw test` | **Tests JUnit — Service Auth** | Exécute les **7 tests automatisés** du micro-service d'authentification (comptes étudiants, entreprises, BCrypt, sessions admin). |
| `cd services/jobs-service; ./mvnw test` | **Tests JUnit — Service Jobs** | Exécute les **14 tests automatisés** du micro-service des offres (anti-scam, SHA-256, salaire min ≥ 10€/h, modération). |
| `cd frontend; npm test` | **Tests Unitaires — Frontend React** | Exécute les tests unitaires Vitest de l'interface React/TypeScript (calculateur Dimona 650h, trajets). |
| `cd frontend; npm run dev` | **Lancer le Site en Direct (Vite)** | Démarre l'interface web locale sur **http://localhost:5173**. |
| `docker compose up --build -d` | **Lancer toute l'architecture Docker** | Démarre les 3 conteneurs (`frontend`, `auth-service`, `jobs-service`) + la base de données SQL. |

