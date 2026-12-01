# FitForge Deployment Guide (GitHub + EthioDeploy)

This guide covers preparing the repository for GitHub, verifying CI, and deploying FitForge to **EthioDeploy** (either via custom `Dockerfile` or EthioDeploy's native Laravel auto-detection).

---

## 1. Repository & GitHub Preparation

1. **Review ignored files** in [`.gitignore`](../.gitignore):
   - `.env`, `.env.production`, `node_modules`, `vendor`, `public/build`, `public/hot`, `public/storage`, `storage/logs/*`, and `storage/phase0_*` are excluded from Git.
2. **Stage and commit your workspace changes** on `main`:
   ```bash
   git status
   git add .
   git commit -m "chore(deploy): prepare FitForge for GitHub CI and EthioDeploy"
   ```
3. **Link your GitHub repository and push `main`**:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
4. **GitHub Actions Verification** ([`.github/workflows/tests.yml`](../.github/workflows/tests.yml)):
   - `build-and-test`: Installs PHP 8.3 + Node 22 dependencies, verifies `npm run types:check`, compiles production assets (`npm run build` with Wayfinder), tests `config:cache` / `route:cache` / `view:cache`, and runs `php artisan test`.
   - `docker-build`: Runs `docker build -t fitforge:ci .` to verify the multi-stage container image builds cleanly on every push/PR.

---

## 2. EthioDeploy Deployment Setup

1. **Connect GitHub to EthioDeploy**:
   - In the EthioDeploy dashboard, create a new project and connect your GitHub repository (`main` branch).
   - Every push to `main` will automatically trigger a zero-downtime deployment.
2. **Attach a Persistent Database Add-on (Required for Production)**:
   - Do **not** rely on SQLite in production (container filesystems reset on every redeploy).
   - Attach a **PostgreSQL** or **MySQL** add-on in EthioDeploy.
   - EthioDeploy injects `DATABASE_URL` automatically, and [`config/database.php`](../config/database.php) is configured with `env('DB_URL', env('DATABASE_URL'))` for `mysql`, `mariadb`, and `pgsql`.
   - [`Dockerfile`](../Dockerfile) includes both `pdo_mysql` and `pdo_pgsql` extensions.
3. **Build Mode**:
   - **Custom Dockerfile (configured in repo)**: Uses [`Dockerfile`](../Dockerfile) + [`docker/entrypoint.sh`](../docker/entrypoint.sh). It compiles Vite/Wayfinder assets, configures OPcache for low-memory containers (`192M` PHP limit, `64M` OPcache), binds Apache to the dynamic `$PORT`, caches config/routes/views, links storage, and runs `php artisan migrate --force` on startup.
   - **Native Laravel Auto-Detect**: Works out of the box if you prefer EthioDeploy's managed PHP-FPM/Nginx builder (disable Dockerfile mode under **Settings → Build & Deploy**).
4. **Health Check**:
   - FitForge exposes Laravel's built-in health endpoint at `/up` (configured in [`bootstrap/app.php`](../bootstrap/app.php)).

---

## 3. Required EthioDeploy Environment Variables

Set these in **Project Settings → Environment Variables** before your first deploy:

| Variable | Recommended Value | Notes |
| --- | --- | --- |
| `APP_NAME` | `FitForge` | Application display name |
| `APP_ENV` | `production` | Disables `/quick-login/{role}` and enables production hardening |
| `APP_DEBUG` | `false` | Never enable debug traces in production |
| `APP_KEY` | *(generate or leave blank on EthioDeploy)* | EthioDeploy auto-generates if blank, or generate via `php artisan key:generate --show` |
| `APP_URL` | `https://<your-app>.ethiodeploy.app` | Required for HTTPS scheme enforcement and root domain matching in `ResolveTenant` |
| `DB_CONNECTION` | `pgsql` or `mysql` | Match the EthioDeploy database add-on you attached |
| `LOG_CHANNEL` | `stderr` | Streams Laravel logs to EthioDeploy's dashboard logs |
| `SESSION_DRIVER` | `database` | Persists sessions in your database add-on |
| `QUEUE_CONNECTION` | `database` | Uses the `jobs` table unless you attach Redis |
| `CACHE_STORE` | `database` | Uses the `cache` table unless you attach Redis |
| `RUN_MIGRATIONS` | `true` | Used by `docker/entrypoint.sh` to run `migrate --force` on boot |
| `RUN_SEED` | `false` | Set to `true` only for an initial demo seed, then switch back to `false` |

---

## 4. Multi-Tenant Domain Notes

- [`ResolveTenant`](../app/Http/Middleware/ResolveTenant.php) skips subdomain extraction for the host matching `APP_URL` (for example `fitforge.ethiodeploy.app`), ensuring the root URL always serves the SaaS platform landing page even if a gym shares that slug.
- Dedicated gym portals remain accessible via `/gym/{slug}` or custom/wildcard tenant subdomains (`{slug}.yourdomain.com`).
