# House of Solupers — Solution Developer's Portal

Official web platform for **Solution Developers (House of Solupers)**, built with React, Vite, Tailwind CSS, GSAP, Express, Prisma, and PostgreSQL. It provides username/password authentication with two server-enforced roles (`ADMIN` and `MEMBER`), Argon2id password hashes, and signed `HttpOnly` session cookies.

## Project Structure

```text
├── prisma/                 # PostgreSQL schema and committed migrations
├── public/                 # Static assets and member portraits (/images)
├── server/                 # Express API, auth/RBAC middleware, CLI & Domain Mentorship engine
└── src/
    ├── App.jsx             # Root router shell, AuthProvider, theme & back navigation
    ├── main.jsx            # React DOM entry point (BrowserRouter)
    ├── api/                # Typed JSON fetch helpers with credentials: 'include'
    ├── context/            # AuthProvider & useAuth hook
    ├── shared/             # Shared hooks, global styles, and reusable UI components
    ├── tests/              # Vitest authentication and RBAC routing tests
    └── features/           # Feature-based modules
        ├── auth/           # LoginPage, MemberDashboard, AdminDashboard, PortalGuard
        ├── collaborations/ # Strategic Alliances page & data
        ├── devbot/         # DevBot assistant widget
        ├── events/         # Events Protocol page & data
        ├── gallery/        # 3D Cube Gallery, Lightbox, StatsModal & gallery data
        ├── home/           # Hero, FoundersCarousel, NoticeSection, TechTicker, Initiatives, Mission
        ├── layout/         # Navbar, Footer, ContactSection
        ├── legacy/         # Presidential Map & Journey Timeline
        ├── mentorship/     # Authenticated Domain Mentorship Chatbot UI
        ├── projects/       # The Arsenal projects showcase
        └── team/           # Soluper Directory, TeamPage, and SoluperProfile
```

## Run locally on Windows

1. Start PostgreSQL on port `5432`, then create a login role (e.g. `soluper`) and a `houseofsoluper` database.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`, `SESSION_SECRET` (32+ random chars), and `COOKIE_SECURE=false` for local HTTP development. Never commit `.env`.
3. Run:

   ```powershell
   npm install
   npx prisma generate
   npm run db:check
   npm run db:migrate
   ```

4. Create the first administrator:

   ```powershell
   $env:ADMIN_USERNAME='club_admin'
   $env:ADMIN_PASSWORD='use-a-strong-unique-password'
   $env:ADMIN_DISPLAY_NAME='Club Administrator'
   npm run admin:bootstrap
   ```

5. Start the site with `npm run dev`, then visit `http://localhost:5173`.

`npm run db:check` distinguishes a stopped database service from rejected database credentials without printing your connection string.

## Validation

```powershell
npm test
npm run build
npm run lint
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the security & persistence design and [DEPLOYMENT.md](./DEPLOYMENT.md) for HTTPS production configuration.
