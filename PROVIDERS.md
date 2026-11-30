# Déploiement Serveur & CI/CD (Docker Hub + GitHub Actions + AWS EC2)

Ce guide explique comment déployer les **3 images Docker versionnées** de StudentGo (`studentgo-web`, `studentgo-auth`, `studentgo-jobs`) + MariaDB sur un serveur Ubuntu public avec **GitHub Actions** et **Release-Please**.

---

## 1. Créer le Serveur Ubuntu (AWS EC2 ou VPS)

1. Lancez une instance **Ubuntu Server 24.04 LTS** (`x86_64`, ex. `t3.small` — 2 Go RAM recommandés pour exécuter 2 JVM Spring Boot + MariaDB + Nginx).
2. Ouvrez les ports entrants **22 (SSH)** et **80 (HTTP)** (et **443** si vous ajoutez un reverse-proxy TLS Caddy/Let's Encrypt).
3. Installez Docker Engine + Docker Compose plugin :
   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker ubuntu
   ```
4. Créez un fichier `~/ .env` sur le serveur à partir de [`.env.example`](./.env.example) avec des mots de passe forts (`DB_PASS`, `DB_ROOT_PASSWORD`, `ADMIN_BOOTSTRAP_PASSWORD`).

---

## 2. Configurer les Secrets GitHub Actions

Dans votre dépôt GitHub (*Settings → Secrets and variables → Actions*), ajoutez :
- `DOCKERHUB_USERNAME` : votre identifiant Docker Hub
- `DOCKERHUB_TOKEN` : jeton d'accès personnel Docker Hub
- `SSH_HOST` : adresse IPv4 publique du serveur
- `SSH_USER` : `ubuntu`
- `SSH_KEY` : clé privée SSH (`ed25519`) autorisée dans `~/.ssh/authorized_keys`

Dans *Settings → Actions → General*, activez **"Read and write permissions"** et **"Allow GitHub Actions to create and approve pull requests"**.

---

## 3. Déclencher une Release Versionnée (Release-Please)

1. Poussez vos commits au format Conventional Commits (`feat: ...`, `fix: ...`) sur la branche `main`.
2. Le job `verify` exécute automatiquement les **21 tests JUnit 5**, les **tests Vitest**, la compilation TypeScript et le `docker build` des 3 images.
3. Fusionnez la Pull Request ouverte automatiquement par **Release-Please** : GitHub Actions publie alors `studentgo-web:<v>`, `studentgo-auth:<v>` et `studentgo-jobs:<v>` sur Docker Hub et redémarre la stack sur le serveur.
