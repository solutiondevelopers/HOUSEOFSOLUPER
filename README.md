# House of Solupers — Solution Developers Portfolio

Official web platform for **Solution Developers (House of Solupers)**, built with React, Vite, Tailwind CSS, GSAP, and an integrated Node.js Domain Mentorship API.

## Project Structure

```text
portfolio/
├── public/                 # Static assets and member portraits (/images)
├── server/                 # Domain Mentorship API server & matching engine
└── src/
    ├── App.jsx             # Root application shell, theme & page routing
    ├── main.jsx            # React DOM entry point
    ├── index.css           # Tailwind CSS entry
    ├── shared/             # Shared hooks, global styles, and reusable UI components
    └── features/           # Feature-based modules
        ├── auth/           # Member Portal & Syndicate registration
        ├── collaborations/ # Strategic Alliances page & data
        ├── devbot/         # DevBot assistant widget
        ├── events/         # Events Protocol page & data
        ├── gallery/        # 3D Cube Gallery, Lightbox, StatsModal & gallery data
        ├── home/           # Hero, FoundersCarousel, NoticeSection, TechTicker, Initiatives, Mission
        ├── layout/         # Navbar, Footer, ContactSection
        ├── legacy/         # Presidential Map & Journey Timeline
        ├── mentorship/     # Fullstack Domain Mentorship Chatbot UI
        ├── projects/       # The Arsenal projects showcase
        └── team/           # Soluper Directory, TeamPage, and SoluperProfile
```

## Scripts

- `npm run dev` — Start Vite dev server (includes Mentorship API middleware)
- `npm run server` — Run standalone Mentorship API server (`node server/index.js`)
- `npm run build` — Build production bundle to `dist/`
- `npm run lint` — Run ESLint across the codebase
