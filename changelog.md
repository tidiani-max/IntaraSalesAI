# Changelog

All notable changes to this project will be documented in this file.

## [2.1.0] - 2026-06-26

### Added
- Added production deployment script `deploy.sh` supporting:
  - Host firewall configuration (UFW ports 80, 443, 22, 5663, 5664).
  - Prerequisites verification (Docker, Nginx, Certbot).
  - Dynamic generation of secure `.env` template for backend credentials.
  - Automated Docker Compose build & start.
  - Host Nginx reverse proxy configuration for `sales.intaraai.com`.
  - Let's Encrypt SSL configuration via Certbot.
- Added redeployment script `redeploy.sh` to automate code pulls, compose rebuilding/restarting, and Nginx reloading.

### Changed
- Parameterized build arguments `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_BACKEND_URL` in `docker-compose.yml` to support dynamic domain configuration during build.
- Updated Docker port mapping for frontend container from `3001:3000` to `5663:3000`.
- Updated Docker port mapping for backend container from `8000:8000` to `5664:8000`.

### Removed
- Removed macOS AppleDouble metadata (`._*`) files from the codebase.
