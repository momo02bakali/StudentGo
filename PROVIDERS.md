# Déploiement Serveur & CI/CD (GHCR / Docker Hub + GitHub Actions + Cloud VPS)

Ce guide explique comment déployer les **3 images Docker versionnées** de StudentGo (`studentgo-web`, `studentgo-auth`, `studentgo-jobs`) + MariaDB sur un serveur Ubuntu public avec **GitHub Actions** et **Release-Please**.

---

## 1. Rendre publiques les 3 images sur GitHub Container Registry (GHCR)

Sur `https://github.com/momo02bakali?tab=packages`, ouvrez chacun des 3 paquets (`studentgo-web`, `studentgo-auth`, `studentgo-jobs`) → **Package settings** → **Change visibility → Public** afin que votre serveur (et le professeur) puissent exécuter `docker compose pull` sans jeton d'authentification.

---

## 2. Créer le Serveur Ubuntu (Hetzner / AWS EC2 / DigitalOcean / Azure)

1. Lancez une instance **Ubuntu Server 24.04 LTS** (`x86_64`, **2 Go RAM** recommandés pour exécuter les 2 JVM Spring Boot + MariaDB + Nginx).
2. Ouvrez les ports entrants **22 (SSH)** et **80 (HTTP)** (et **443** si vous ajoutez un nom de domaine avec Caddy/Let's Encrypt).
3. Connectez-vous en SSH et installez Docker Engine + Docker Compose :
   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker $USER
   newgrp docker
   ```
4. Créez le fichier `~/.env` sur le serveur à partir de [`.env.example`](./.env.example) en remplaçant `DB_PASS`, `DB_ROOT_PASSWORD`, `ADMIN_BOOTSTRAP_PASSWORD` et en ajoutant l'IP publique du serveur dans `CORS_ALLOWED_ORIGINS` (ex. `http://<IP_SERVEUR>`).

---

## 3. Configurer les Secrets GitHub Actions (Déploiement Automatique SSH)

Dans votre dépôt GitHub (*Settings → Secrets and variables → Actions*), ajoutez :
- `SSH_HOST` : adresse IPv4 publique du serveur
- `SSH_USER` : `ubuntu` (ou `root` selon l'hébergeur)
- `SSH_KEY` : clé privée SSH (`ed25519`) autorisée dans `~/.ssh/authorized_keys`
- *(Optionnel)* `DOCKERHUB_USERNAME` et `DOCKERHUB_TOKEN` si vous souhaitez également publier sur Docker Hub en plus de GHCR.

---

## 4. Déclencher une Release Versionnée (Release-Please)

1. Poussez vos commits au format Conventional Commits (`feat: ...`, `fix: ...`) sur la branche `main`.
2. Le job `verify` exécute automatiquement les **21 tests JUnit 5**, les **tests Vitest**, la compilation TypeScript et le `docker build` des 3 images.
3. Fusionnez la Pull Request ouverte automatiquement par **Release-Please** : GitHub Actions publie alors `studentgo-web:<v>`, `studentgo-auth:<v>` et `studentgo-jobs:<v>` et met automatiquement à jour la stack sur le serveur distant via `docker compose pull && docker compose up -d`.
