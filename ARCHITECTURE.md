# House of Soluper — Authentication, RBAC & Persistence Architecture

## Overview
- **Frontend:** React 19 + Vite (`src/`) with React Router (`/` public site, `/login`, `/member`, `/admin`), served from `dist/` in production and via Vite (`:5173`) proxying `/api` to Express (`:3001`) in development.
- **Backend:** Express (`server/`) handling `/api/auth/*`, `/api/member/*`, `/api/admin/*`, `/api/health`, and `/api/mentorship/*`.
- **Database:** PostgreSQL managed via Prisma (`prisma/schema.prisma`, `prisma/migrations/`). Both authentication/sessions and mentorship sessions/escalations persist in PostgreSQL so multi-instance deployments do not rely on shared local JSON files.

## Roles & Access Model
- Exactly two server-defined roles (`Role` enum in Prisma): `ADMIN` and `MEMBER`.
- `requireAuth` reads the **signed** `HttpOnly` cookie, validates the SHA-256 hashed session token in PostgreSQL (`revokedAt IS NULL`, `expiresAt > now`), enforces a 20-minute inactivity timeout (`ADMIN_IDLE_TIMEOUT_MINUTES`) for `ADMIN` sessions, reloads the user and role from PostgreSQL on every request, rejects inactive users, and safely updates `lastSeenAt`.
- `requireRole(...roles)` returns `403` when the database-loaded `req.user.role` does not match.
- Public self-registration is disabled. Only `ADMIN` users can provision or manage accounts via `/api/admin/users`, and the server prevents demoting or deactivating the final active `ADMIN`.

## Data Model (`prisma/schema.prisma`)
- **Bootstrapping:** `npm run admin:bootstrap` validates username (`3–64` lowercase chars `[a-z0-9._@-]`) and strong password (`12–128` chars with `>=3` classes, or `>=16` chars with `>=2` classes).
- **`User`**: `id`, `username` (`@unique`, normalized lowercase, 3–64 chars), `displayName`, `passwordHash` (Argon2id), `role` (`ADMIN | MEMBER`), `isActive`, `createdAt`, `updatedAt`, `lastLoginAt`.
- **`Session`**: `id`, `tokenHash` (unique SHA-256 digest), `userId`, `expiresAt`, `createdAt`, `lastSeenAt`, `revokedAt` (nullable), indexed on `userId` and `expiresAt`.
- **`AuditLog`**: `id`, `actorUserId`, `action`, `targetUserId`, `metadata`, `createdAt`. Records `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`, `BOOTSTRAP_ADMIN_CREATED`, `ADMIN_USER_CREATED`, `USER_ROLE_CHANGED`, `USER_ACTIVATED`, `USER_DEACTIVATED`, `USER_PASSWORD_RESET`, `USER_PROFILE_UPDATED`, `ESCALATION_TICKET_CREATED`, and `ESCALATION_TICKET_MODERATED`.
- **`MentorshipSession`**: `id`, `userId` (FK → `User.id`), `domain`, `messages` (`Json`), `createdAt`, `updatedAt`.
- **`EscalationTicket`**: `id`, `ticketCode` (`@unique`), `memberUserId` (FK → `User.id`), `sessionId`, `domain`, `assignedLead`, `assignedRole`, `doubt`, `status` (`QUEUED | IN_REVIEW | RESOLVED | DISMISSED`), `moderatorNote`, `moderatedByUserId`, `createdAt`, `updatedAt`.

## Endpoints & Data Exposure Rules
- **Public:**
  - Static marketing pages (`/`, `/team`, `/team/:id`, `/projects`, `/gallery`, `/legacy`, `/events`, `/collabs`)
  - `GET /api/health`
  - `GET /api/mentorship/health`, `GET /api/mentorship/domains` (public read-only domain catalog)
- **Auth (`/api/auth/*`):**
  - `POST /api/auth/login` (strict `{ username, password }`, IP + username rate-limited, returns `{ user, redirectTo }`)
  - `POST /api/auth/logout` (revokes current session and clears cookie)
  - `GET /api/auth/me` (`requireAuth`)
- **Member (`/api/member/*` & `/api/mentorship/*`):**
  - `GET /api/member/dashboard` (`ADMIN` or `MEMBER`) — returns `req.user` profile, club tracks, and only `req.user`'s own `myEscalations`.
  - `GET|DELETE /api/mentorship/session`, `GET|DELETE /api/mentorship/sessions/:sessionId`, `POST /api/mentorship/chat`, `POST /api/mentorship/escalate` (`requireAuth`) — derives user identity strictly from `req.user` and enforces `userId` ownership (`403` cross-user).
- **Admin (`/api/admin/*`, `ADMIN` only):**
  - `GET /api/admin/dashboard` — aggregate counts only (`totalUsers`, `activeUsers`, `activeAdmins`, `activeMembers`, `activeSessions`, `openEscalations`).
  - `GET|POST /api/admin/users`, `PATCH /api/admin/users/:id` — user management (displayName, role, isActive, password reset); revokes target sessions on disable, role change, or password reset.
  - `GET /api/admin/escalations`, `PATCH /api/admin/escalations/:ticketId` — escalation review & status/note moderation.
- **Sanitization:** Password hashes, session tokens/records, internal `AuditLog` entries, and other members' private data are never returned in API responses or logs.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the full production deployment runbook, Docker Compose testing setup, reverse-proxy/TLS configuration, secret rotation, and security verification checklist.

## Security & Production Deployment Settings
Required environment variables in production:
- `NODE_ENV=production` (enables `Secure` flag on session cookies and serves built `dist/`)
- `PORT=3001` (or platform-assigned port)
- `DATABASE_URL` (PostgreSQL connection string)
- `SESSION_SECRET` (minimum 32-character CSPRNG secret for signing `HttpOnly` cookies)
- `SESSION_COOKIE_NAME=soluper_sid`
- `SESSION_TTL_HOURS=168`
- `ADMIN_IDLE_TIMEOUT_MINUTES=20` (inactivity auto-logout for `ADMIN` sessions)
- `CORS_ALLOWED_ORIGIN` (leave blank for single-origin deployment; set only for an intentional cross-origin frontend origin)
- Reverse proxy: terminate TLS upstream (`HTTPS`) so `app.set('trust proxy', 1)` honors `X-Forwarded-Proto` and client IP headers.

## Bootstrapping the First Admin (No Default Password)
```bash
ADMIN_USERNAME="your_admin" \
ADMIN_DISPLAY_NAME="Lead Admin" \
ADMIN_PASSWORD="your-strong-12+-char-password" \
npm run admin:bootstrap
```

## Prisma Migration Commands & Safe Rollback
- **Build & deploy sequence:**
  ```bash
  npx prisma generate
  npx prisma migrate deploy
  npm run build
  npm start
  ```
- **Logical backup prior to production migrations:**
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --file="backup_$(date +%Y%m%d_%H%M%S).dump"
  ```
- **Rollback guidance:** Never edit applied files in `prisma/migrations/`. Restore from the pre-migration `pg_dump` via `pg_restore --clean --if-exists -d "$DATABASE_URL" backup.dump`, or apply a corrective forward migration (`npx prisma migrate resolve --rolled-back <migration_name>`).
