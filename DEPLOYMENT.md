# Production Deployment Guide — House of Soluper

> **Important:** Deployment is complete only after provisioning a persistent PostgreSQL database, configuring all required secrets in your runtime environment (outside source control), running `npx prisma migrate deploy`, creating the initial `ADMIN` via `npm run admin:bootstrap`, and verifying TLS/HTTPS termination.

## 1. Single-Origin Production Architecture

In production (`NODE_ENV=production`), a single Node/Express process (`server/index.js`) serves:
- `/api/*` endpoints (`/api/health`, `/api/auth/*`, `/api/member/*`, `/api/admin/*`, `/api/mentorship/*`), returning JSON `404` for unknown `/api/*` routes.
- Static assets from `dist/` (`express.static` with `index: false`).
- SPA fallback to `dist/index.html` for non-API `GET`/`HEAD` requests so React Router routes (`/`, `/team`, `/login`, `/member`, `/admin`, etc.) resolve cleanly on refresh without CORS overhead.

---

## 2. Required & Optional Environment Variables

Copy `.env.example` to `.env` locally (never commit `.env`) or inject these variables via your hosting provider's secret manager:

| Variable | Required in Prod | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection URI (`postgresql://USER:PASS@HOST:5432/DB?sslmode=require`) |
| `SESSION_SECRET` | Yes | >= 32-character CSPRNG secret for signing `HttpOnly` session cookies (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `NODE_ENV` | Yes | Must be `production` |
| `PORT` | Yes | Listening port (default `3001`) |
| `COOKIE_SECURE` | Recommended | Defaults to `true` when `NODE_ENV=production`. Keep `true` behind HTTPS; set `false` **only** for local plain-HTTP `docker compose` testing |
| `CORS_ALLOWED_ORIGIN` | No | Comma-separated allowed origins **only** if frontend and API are intentionally hosted on different origins; leave blank for same-origin deployment |
| `ADMIN_USERNAME` | Bootstrap only | Initial `ADMIN` username (3–64 lowercase chars) for one-time `npm run admin:bootstrap` |
| `ADMIN_PASSWORD` | Bootstrap only | Strong password (>= 12 chars, >= 3 character classes) for one-time `npm run admin:bootstrap` |
| `ADMIN_DISPLAY_NAME` | Bootstrap only | Initial `ADMIN` display name |
| `SESSION_COOKIE_NAME` | No | Cookie name (default `soluper_sid`) |
| `SESSION_TTL_HOURS` | No | Session lifetime in hours (default `168` / 7 days) |
| `ADMIN_IDLE_TIMEOUT_MINUTES` | No | Inactivity auto-logout timeout in minutes for `ADMIN` sessions (default `20`) |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` | No | Optional mentorship LLM API keys |

---

## 3. HTTPS & Reverse-Proxy Secure Cookie Behavior

- Express sets `app.set('trust proxy', 1)` so `X-Forwarded-For` (rate limiting) and `X-Forwarded-Proto` are honored behind a reverse proxy (Nginx, Caddy, Cloudflare, AWS ALB, Render, Railway, Fly.io).
- Session cookies are issued with:
  - `HttpOnly: true` (inaccessible to `document.cookie` / XSS)
  - `Signed: true` (HMAC-verified by `cookie-parser` using `SESSION_SECRET`)
  - `SameSite: 'lax'` (mitigates CSRF on state-changing requests while preserving top-level navigation)
  - `Secure: true` (when `COOKIE_SECURE=true` or `NODE_ENV=production` without `COOKIE_SECURE=false`)
- **Reverse proxy requirements:**
  - Terminate TLS (`HTTPS`) at the proxy and redirect all HTTP traffic (`80`) to HTTPS (`443`) with HSTS enabled.
  - Forward standard headers (`Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`).
  - Never cache `/api/*` responses at the proxy/CDN layer.

---

## 4. Persistent Database Requirements & Backups

- **Persistent PostgreSQL:** All users, hashed sessions, audit logs, mentorship chat sessions, and escalation tickets live in PostgreSQL. Never run production on ephemeral container storage without a persistent managed PostgreSQL instance or persistent block volume (`postgres_data` in `docker-compose.yml`).
- **Automated Backups:**
  - Schedule daily automated logical backups (`pg_dump`) or provider point-in-time recovery (PITR), encrypted at rest and stored off-host:
    ```bash
    pg_dump "$DATABASE_URL" --format=custom --no-owner --file="backup_$(date +%Y%m%d_%H%M%S).dump"
    ```
  - Test restores regularly into a staging PostgreSQL database:
    ```bash
    pg_restore --clean --if-exists --no-owner -d "$STAGING_DATABASE_URL" backup.dump
    ```

---

## 5. Prisma Migration Deployment & Safe Rollback

- Keep `prisma/migrations/` committed in Git; never edit or delete already-applied migration files.
- Always take a `pg_dump` backup immediately before applying production migrations.
- Apply committed migrations (never `prisma migrate dev` or `prisma db push`) in production:
  ```bash
  npx prisma migrate deploy
  ```
- Inspect migration state anytime with:
  ```bash
  npx prisma migrate status
  ```
- **Rollback procedure:** If a migration fails or introduces a regression, halt app writes, restore the pre-migration `pg_dump` backup (`pg_restore`), or deploy a corrective forward migration (`npx prisma migrate resolve --rolled-back <migration_name>`).

---

## 6. Secret Rotation

- **`SESSION_SECRET`:** Rotating `SESSION_SECRET` invalidates existing signed session cookies cleanly (requiring active users to re-authenticate; expired/old DB rows remain harmless until purged). Rotate during a planned maintenance window or update and restart all app instances together.
- **Database Credentials (`DATABASE_URL`):** Create a new DB role/password in PostgreSQL, update `DATABASE_URL` in the secret manager, redeploy/restart the app, verify `GET /api/health`, then revoke the old DB credentials.
- **Admin Password:** Rotate via `PATCH /api/admin/users/:id` (from an authenticated `ADMIN` session), which hashes the new password with Argon2id, revokes all active sessions for that user, and logs `USER_PASSWORD_RESET` in `AuditLog`.
- **LLM Keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`):** Rotate in provider console, update runtime env, restart app, and revoke the old key.

---

## 7. Local Production-Like Testing with Docker Compose

Verify `.env` contains local-testing values for `POSTGRES_PASSWORD`, `SESSION_SECRET` (32+ chars), `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_DISPLAY_NAME`, and `COOKIE_SECURE=false` (since local Docker testing runs over `http://localhost:3001`):

```bash
cp .env.example .env
# Edit .env with local test secrets (do not commit .env)

docker compose up -d --build
docker compose exec app npx prisma migrate deploy
docker compose exec app npm run admin:bootstrap
```

Then visit `http://localhost:3001` and verify `GET /api/health` returns `{"ok":true,"db":"connected"}`. Tear down with `docker compose down` (or `docker compose down -v` to wipe the local test DB volume).

---

## 8. Security Verification Checklist

Verify every item against your deployed staging/production environment before opening access:

1. **Wrong password returns generic `401`:** Submit an unknown username and a wrong password to `POST /api/auth/login` — both return HTTP `401` with `{"error":"Invalid username or password"}` and no account-enumeration hints.
2. **`MEMBER` cannot call any `/api/admin` endpoint:** Authenticated as a `MEMBER`, request `GET /api/admin/dashboard`, `GET /api/admin/users`, `POST /api/admin/users`, `PATCH /api/admin/users/:id`, `GET /api/admin/escalations`, and `PATCH /api/admin/escalations/:id` — every request returns HTTP `403`.
3. **Direct navigation to `/admin` does not grant access:** Navigate directly in a fresh browser bar to `https://<host>/admin` while unauthenticated (redirects to `/login`) and while authenticated as `MEMBER` (redirects to `/member` and renders no admin UI or API data).
4. **Role tampering in browser storage has no effect:** Set arbitrary `role`, `user`, or token keys in `localStorage` / `sessionStorage` or append `?role=ADMIN` to URLs / login bodies — server authorization uses only the signed `HttpOnly` cookie and database `User.role`; login payload with extra `role` field returns `400`.
5. **Logout revokes the session:** Capture the `soluper_sid` cookie before `POST /api/auth/logout`, call `POST /api/auth/logout` (returns `204` and clears cookie), then replay the captured cookie against `GET /api/auth/me` — returns HTTP `401` (`Session.revokedAt` is set).
6. **Deactivated accounts lose access:** Disable an active user via `PATCH /api/admin/users/:id` (`{"isActive": false}`) — their existing session immediately receives `401` on `GET /api/auth/me` and fresh login attempts return generic `401`.
7. **Deployment uses HTTPS and secure cookies:** Inspect `Set-Cookie` on `POST /api/auth/login` over `https://<host>` — confirm `HttpOnly`, `SameSite=Lax`, and `Secure` flags are present, and `http://<host>` redirects to `https://<host>`.
8. **No secrets or database files are committed:** Run `git status` and `git ls-files` to confirm `.env`, `*.dump`, `*.sqlite*`, and `server/data/*.json` are not tracked and `.env.example` contains only empty/placeholder values.

---

## 9. Exact Command Reference

- **Local development (Vite `:5173` + Express `:3001`):**
  ```bash
  npm run dev
  ```
- **Database migrations (development vs production):**
  ```bash
  npx prisma migrate dev --name <change_name>   # development
  npx prisma migrate deploy                      # production
  ```
- **Initial admin creation (one-time CLI):**
  ```bash
  ADMIN_USERNAME="root_admin" ADMIN_DISPLAY_NAME="Root Admin" ADMIN_PASSWORD="<strong-password>" npm run admin:bootstrap
  ```
- **Tests & Lint:**
  ```bash
  npm test
  npm run test:backend
  npm run test:frontend
  npm run lint
  ```
- **Production build:**
  ```bash
  npx prisma generate
  npm run build
  ```
- **Production start (serves built `dist/` + API on single origin):**
  ```bash
  NODE_ENV=production npm start
  ```
