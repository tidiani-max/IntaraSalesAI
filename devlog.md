# Devlog

## 2026-06-26 - Implementing Docker-based Deployment & SSL

### Context & Goal
The goal was to configure production deployment scripts (`deploy.sh` and `redeploy.sh`) for the `IntaraSalesAI` application targeting the domain `sales.intaraai.com`. The deployment had to utilize Docker Compose and configure host-level Nginx with Let's Encrypt SSL, using custom ports (`5663` for frontend, `5664` for backend).

### Design Decisions & Implementation Detail

1. **Parameterizing Frontend API URLs**:
   Next.js compiles and bakes `NEXT_PUBLIC_` environment variables into client-side JS bundles at build time. To keep the Docker image configurable without modifying code, we modified `docker-compose.yml` to accept build-time `args` for `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_BACKEND_URL`, falling back to `http://localhost:8000` if not defined.

2. **Safe Sourcing in Shell Scripts**:
   Instead of using fragile string manipulation/parsing like `export $(grep -v '^#' ... | xargs)` which can break with special characters, we adopted standard bash sourcing:
   ```bash
   if [ -f "$ENV_PATH" ]; then
       set -a
       source "$ENV_PATH"
       set +a
   fi
   ```
   This safely exports variables to the environment of the docker-compose process, ensuring build arguments are correctly passed during composition.

3. **Nginx Proxy and URL Rewrites**:
   FastAPI routes in the backend are registered on the root path `/` (e.g. `/auth/login`). To route API calls through `sales.intaraai.com/api/`, Nginx is configured to strip the `/api` prefix before forwarding requests to backend port `5664`:
   ```nginx
   location /api/ {
       rewrite ^/api/(.*)$ /$1 break;
       proxy_pass http://127.0.0.1:5664;
       ...
   }
   ```
   Additionally, we added a fallback route for static uploads (`/uploads/`) directly forwarding to FastAPI to prevent broken media assets in client browsers.

4. **Cleanup**:
   Removed residual macOS metadata files (`._*`) that accumulated from storage operations to ensure a clean working tree.
