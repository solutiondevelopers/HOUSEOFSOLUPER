/**
 * Domain knowledge base and club mentor directory for the Solution Developers Mentorship Chatbot.
 */

export const CLUB_MENTORS = [
  {
    name: "Hariom Sandve",
    role: "Founder & Chief Executive Lead",
    domain: "Business & Strategy",
    status: "Active",
    location: "Pune, India",
    skills: ["Strategy", "Management", "Operations", "Growth"],
  },
  {
    name: "Prem Gosawi",
    role: "Chief Technical Architect",
    domain: "Backend",
    status: "Active",
    location: "Google, Bangalore",
    skills: ["Go", "PostgreSQL", "Redis", "Kafka"],
  },
  {
    name: "Sammed Chaugule",
    role: "President",
    domain: "Mobile",
    status: "Active",
    location: "Meta, Bangalore",
    skills: ["Flutter", "React Native", "Swift", "Firebase"],
  },
  {
    name: "Sneha Jadhav",
    role: "President",
    domain: "Full Stack",
    status: "Active",
    location: "Mumbai, India",
    skills: ["Leadership", "Management", "Operations"],
  },
  {
    name: "Pritee Badave",
    role: "Operational Lead",
    domain: "DevOps",
    status: "Active",
    location: "Pune, India",
    skills: ["Operations", "Agile", "Communication"],
  },
  {
    name: "Parth Chaudhari",
    role: "Technical Lead",
    domain: "Full Stack",
    status: "Active",
    location: "Bangalore, India",
    skills: ["React", "Node.js", "System Design"],
  },
  {
    name: "Avinash Ailwad",
    role: "Documentation Lead",
    domain: "Security",
    status: "Active",
    location: "Google, Singapore",
    skills: ["Pen Testing", "OAuth", "Cryptography", "Auditing"],
  },
  {
    name: "Riddhi Chaudhari",
    role: "Event Lead",
    domain: "Frontend",
    status: "Active",
    location: "Cognizant, Kolkata",
    skills: ["Vue.js", "React", "WebGL", "GSAP"],
  },
  {
    name: "Dipali Gundgal",
    role: "Legal Lead",
    domain: "Security",
    status: "Active",
    location: "Delhi, India",
    skills: ["Governance", "Compliance", "Drafting"],
  },
  {
    name: "Omkar Bhagepalle",
    role: "Accountability Lead",
    domain: "Backend",
    status: "Active",
    location: "Hyderabad, India",
    skills: ["Quality Control", "Management", "Tracking"],
  },
  {
    name: "Rohan Vyavhare",
    role: "Media Lead",
    domain: "Design",
    status: "Active",
    location: "Mumbai, India",
    skills: ["Content Creation", "Design", "PR"],
  },
  {
    name: "Kaveri Jadhav",
    role: "Project & Research Lead",
    domain: "AI & Data",
    status: "Active",
    location: "Pune, India",
    skills: ["Research", "Data Science", "Python"],
  },
];

export const CLUB_PROJECTS = [
  {
    title: "Edu-Advisory",
    desc: "AI-driven educational counseling platform helping students choose the right career path.",
    tags: ["React", "Python", "LLMs"],
  },
  {
    title: "Digi-Traffic",
    desc: "Smart city traffic management system using IoT sensors and real-time computer vision.",
    tags: ["Python", "IoT", "TensorFlow"],
  },
  {
    title: "DevForge CLI",
    desc: "A developer tool that scaffolds production-ready microservices in seconds.",
    tags: ["Go", "Rust", "Docker"],
  },
];

export const DOMAIN_PROFILES = {
  "Full Stack": {
    id: "Full Stack",
    tagline: "End-to-end architecture: React, Node.js, TypeScript, APIs & System Design",
    stack: ["React", "Node.js", "TypeScript", "REST/GraphQL", "PostgreSQL", "System Design"],
    starterQuestions: [
      "How should I structure a Full Stack React + Node.js project?",
      "How do I debug CORS or auth cookie issues between frontend and API?",
      "What is the best roadmap to become a Full Stack Soluper?",
    ],
    roadmap: [
      "1. Core Web & JS/TS: Master async/await, closures, TypeScript types, and HTTP semantics.",
      "2. Frontend Architecture: Component composition, state lifting vs context/store, React Query/fetch patterns.",
      "3. Backend & DB: Express/Fastify/Node APIs, Zod/schema validation, PostgreSQL indexing, migrations.",
      "4. Production Readiness: Auth (JWT/HTTP-only cookies), rate limiting, error boundaries, Docker deployment.",
    ],
  },
  Frontend: {
    id: "Frontend",
    tagline: "UI engineering, React/Vue, Tailwind CSS, GSAP motion, WebGL & accessibility",
    stack: ["React", "Vue.js", "Tailwind CSS", "GSAP", "WebGL", "Accessibility"],
    starterQuestions: [
      "When should I use useMemo/useCallback vs keeping components simple?",
      "How do I prevent GSAP ScrollTrigger memory leaks in React?",
      "How do I make responsive UI layouts clean across mobile and desktop?",
    ],
    roadmap: [
      "1. Semantic HTML & Modern CSS: Flexbox, Grid, responsive units, WCAG contrast & keyboard navigation.",
      "2. Component Engineering: Predictable state, custom hooks, clean prop boundaries, error/loading states.",
      "3. Motion & Craft: CSS transitions, GSAP timelines with `gsap.context()` cleanup on unmount.",
      "4. Web Performance: Code splitting, image optimization, minimizing unnecessary re-renders.",
    ],
  },
  Backend: {
    id: "Backend",
    tagline: "High-throughput APIs, Go, PostgreSQL, Redis caching, Kafka & scalability",
    stack: ["Go", "Node.js", "PostgreSQL", "Redis", "Kafka", "REST/gRPC"],
    starterQuestions: [
      "How do I fix slow PostgreSQL queries and N+1 problems?",
      "When should I introduce Redis caching or Kafka queues?",
      "How do I design clean REST API error handling and pagination?",
    ],
    roadmap: [
      "1. API Fundamentals: Idempotency, status codes, validation, cursor vs offset pagination.",
      "2. Relational Mastery: Normalization, composite indexes, `EXPLAIN ANALYZE`, connection pooling.",
      "3. Caching & Async: Cache-aside with Redis, TTL invalidation, background workers & Kafka/queues.",
      "4. Reliability: Structured logging, health checks, graceful shutdown, timeouts & retries.",
    ],
  },
  "AI & Data": {
    id: "AI & Data",
    tagline: "Python, PyTorch, TensorFlow, LLMs, RAG systems & data pipelines",
    stack: ["Python", "PyTorch", "TensorFlow", "LLMs", "RAG", "Data Pipelines"],
    starterQuestions: [
      "How do I build a reliable RAG chatbot without hallucinations?",
      "How do I diagnose overfitting vs underfitting in PyTorch/TensorFlow?",
      "How can I start writing a technical AI research paper in the club?",
    ],
    roadmap: [
      "1. Python & Data Foundations: NumPy, Pandas, clean train/val/test splits without data leakage.",
      "2. ML & Deep Learning: Loss curves, regularization, feature engineering, PyTorch training loops.",
      "3. Modern LLM Systems: Chunking strategies, embeddings, hybrid retrieval, structured JSON outputs, evals.",
      "4. Research & Production: Reproducible experiments, latency/cost tracking, clear ablation studies.",
    ],
  },
  Mobile: {
    id: "Mobile",
    tagline: "Cross-platform & native apps with Flutter, React Native, Swift & Firebase",
    stack: ["Flutter", "React Native", "Swift", "Firebase", "Offline Sync"],
    starterQuestions: [
      "Flutter vs React Native: which should I pick for my club project?",
      "How should I manage state and offline caching in mobile apps?",
      "How do I structure Firebase Auth and Firestore rules safely?",
    ],
    roadmap: [
      "1. UI & Navigation: Responsive screens, platform conventions (iOS/Android), deep linking.",
      "2. State & Architecture: Riverpod/Bloc (Flutter) or Zustand/React Query (RN), clean repository layer.",
      "3. Storage & Sync: Local persistence (SQLite/Hive/AsyncStorage) + optimistic updates.",
      "4. Release Quality: Profiling 60fps animations, crash reporting, secure token storage (Keychain/Keystore).",
    ],
  },
  DevOps: {
    id: "DevOps",
    tagline: "Containers, Kubernetes, CI/CD automation, Terraform & cloud operations",
    stack: ["Docker", "Kubernetes", "CI/CD", "Terraform", "GitHub Actions"],
    starterQuestions: [
      "How do I write a clean multi-stage Dockerfile for React or Node?",
      "How should I set up a CI/CD pipeline with tests before deploy?",
      "What are the core Kubernetes concepts I need to know first?",
    ],
    roadmap: [
      "1. Linux, Git & Networking: SSH, DNS, TLS/HTTPS, reverse proxies (Nginx/Caddy), systemd/processes.",
      "2. Containers: Multi-stage Dockerfiles, `.dockerignore`, non-root users, compose for local stacks.",
      "3. CI/CD & IaC: GitHub Actions (lint -> test -> build -> deploy), Terraform remote state.",
      "4. Orchestration & Observability: Kubernetes Pods/Deployments/Services, logs, metrics, alerts.",
    ],
  },
  Security: {
    id: "Security",
    tagline: "AppSec, OAuth 2.0, Pen Testing, Cryptography, Auditing & Governance",
    stack: ["OAuth 2.0", "Pen Testing", "Cryptography", "OWASP Top 10", "Auditing"],
    starterQuestions: [
      "JWT in localStorage vs HTTP-only cookies: what is safer?",
      "What should I check in an OWASP security audit before launch?",
      "How does OAuth 2.0 Authorization Code + PKCE flow work?",
    ],
    roadmap: [
      "1. Web Security Basics: Same-Origin Policy, CORS, XSS, CSRF, SQLi/NoSQLi parameterization.",
      "2. Auth & Crypto: Argon2/bcrypt password hashing, OAuth2 + PKCE, short-lived JWTs + refresh rotation.",
      "3. Auditing & Pen Testing: Dependency scanning, least-privilege RBAC, rate limiting, threat modeling.",
      "4. Governance & Privacy: Secret management, audit trails, data minimization & compliance.",
    ],
  },
  Design: {
    id: "Design",
    tagline: "Figma systems, UX flows, motion design, typography & brand identity",
    stack: ["Figma", "Tailwind CSS", "Design Systems", "Prototyping", "Motion"],
    starterQuestions: [
      "How do I build a scalable component library & tokens in Figma?",
      "How can designers and developers hand off UI specs smoothly?",
      "What are practical tips to make dark and light themes look cohesive?",
    ],
    roadmap: [
      "1. Visual Hierarchy: 8px spacing scale, typographic contrast, semantic color tokens (surface/text/accent).",
      "2. UX & Flows: User journeys, empty/loading/error states, mobile-first ergonomics.",
      "3. Figma Mastery: Auto Layout, variants, variables for Light/Dark theming, clickable prototypes.",
      "4. Dev Handoff: Consistent naming between Figma tokens and Tailwind theme config.",
    ],
  },
  "Business & Strategy": {
    id: "Business & Strategy",
    tagline: "Product strategy, hackathon pitching, partnerships & club execution",
    stack: ["Product Strategy", "Roadmapping", "Pitching", "Operations", "Growth"],
    starterQuestions: [
      "How do we scope an MVP for a 24-hour hackathon without burning out?",
      "How do we pitch a technical club project to judges or partners?",
      "How should a project team divide roles and track milestones?",
    ],
    roadmap: [
      "1. Problem Clarity: Define the exact user pain, measurable outcome, and 1 core workflow.",
      "2. MVP Scoping: Cut nice-to-haves ruthlessly; ship a working end-to-end demo early.",
      "3. Team Cadence: Clear ownership (Frontend, Backend, AI/Design), short syncs, issue tracking.",
      "4. Storytelling: Problem -> Live Demo -> Architecture -> Impact & Next Steps.",
    ],
  },
};

export const DOMAIN_TOPICS = [
  {
    domain: "Full Stack",
    keywords: ["cors", "cookie", "proxy", "fullstack", "full stack", "monorepo", "structure", "folder", "architecture", "rest api", "fetch", "axios"],
    title: "Full Stack Project Structure & Frontend-Backend Integration",
    answer: [
      "Keep a clean separation of concerns between your UI layer, API client, and backend services:",
      "1. **Shared Contracts**: Define request/response schemas (e.g., Zod or TypeScript interfaces) so frontend and backend never drift.",
      "2. **CORS & Cookies**: In local dev, configure a Vite `server.proxy` for `/api` so frontend and backend share the same origin—eliminating CORS headaches. In production, whitelist exact origins and set `credentials: true` with `SameSite=Lax` (or `None; Secure` on HTTPS).",
      "3. **Error Handling**: Return consistent JSON errors (`{ error, code, details }`) from the backend and handle loading/error/retry states explicitly in your React hooks.",
    ],
    followUps: [
      "How should I handle authentication tokens in a Full Stack app?",
      "Show me a clean folder structure for React + Node.js",
    ],
  },
  {
    domain: "Frontend",
    keywords: ["react", "useeffect", "usememo", "usecallback", "rerender", "re-render", "state", "context", "gsap", "scrolltrigger", "tailwind", "responsive", "css", "vue", "webgl"],
    title: "React Rendering, State & GSAP Lifecycle Guidance",
    answer: [
      "Great Frontend engineering balances smooth UX with predictable component lifecycles:",
      "1. **State Placement**: Keep state as close as possible to where it's used. Use Context only for low-frequency global values (like theme or auth user), and avoid memoizing everything prematurely unless profiling shows heavy renders.",
      "2. **GSAP / ScrollTrigger in React**: Always wrap animations in `gsap.context(() => { ... }, containerRef)` inside `useEffect` and return `() => ctx.revert()`. That prevents ghost pins and stale triggers when navigating pages.",
      "3. **Responsive Tailwind**: Design mobile-first (`p-4 sm:p-6 md:p-8`), test overflow with `overflow-x-hidden`, and keep interactive targets at least `40px` tall.",
    ],
    followUps: [
      "How do I optimize slow React lists or heavy components?",
      "What accessibility checks should I run on my UI?",
    ],
  },
  {
    domain: "Backend",
    keywords: ["sql", "postgres", "postgresql", "n+1", "index", "query", "redis", "cache", "kafka", "queue", "pagination", "api", "go", "golang", "database", "db", "schema", "latency"],
    title: "Backend Scalability, Query Optimization & Caching",
    answer: [
      "When optimizing backend services, measure before tuning:",
      "1. **Eliminate N+1 Queries**: Batch related fetches with `JOIN`s or `WHERE id = ANY($1)` instead of querying inside loops. Run `EXPLAIN (ANALYZE, BUFFERS)` on slow queries and add composite indexes matching your `WHERE` + `ORDER BY` columns.",
      "2. **Redis Caching**: Use cache-aside (`GET` -> miss -> DB -> `SET EX`) for read-heavy endpoints. Always set a TTL and invalidate keys explicitly on writes.",
      "3. **Kafka / Queues**: Offload non-blocking tasks (emails, analytics, heavy AI jobs) to background workers so HTTP request latency stays low (<100ms).",
    ],
    followUps: [
      "Cursor pagination vs offset pagination—which should I use?",
      "How do I design idempotent API endpoints?",
    ],
  },
  {
    domain: "AI & Data",
    keywords: ["rag", "llm", "prompt", "embedding", "vector", "hallucination", "pytorch", "tensorflow", "overfit", "overfitting", "underfitting", "model", "dataset", "train", "python", "research", "paper", "nlp", "cv"],
    title: "AI Systems, RAG Reliability & ML Debugging",
    answer: [
      "Whether building an LLM app (like Edu-Advisory) or training custom models (like Digi-Traffic):",
      "1. **Reducing RAG Hallucinations**: Chunk documents by semantic boundaries (300–600 tokens with ~15% overlap), combine vector search with keyword/BM25 retrieval, instruct the model to cite sources or say *'I don't know'* when context is missing, and build an eval set of 20–50 real Q&A pairs.",
      "2. **Diagnosing Overfitting**: If train loss drops while validation loss rises, add dropout/weight decay, simplify the model, augment training data, or check for train/test data leakage.",
      "3. **Research Papers**: Start with a clear problem statement, strong baseline comparison, and reproducible ablation table showing *why* your approach improves metrics.",
    ],
    followUps: [
      "How do I evaluate a RAG pipeline systematically?",
      "How can I pick a dataset and baseline for a club research project?",
    ],
  },
  {
    domain: "Mobile",
    keywords: ["flutter", "react native", "swift", "android", "ios", "mobile", "firebase", "firestore", "offline", "riverpod", "bloc", "app"],
    title: "Mobile Architecture, Cross-Platform Choice & Offline Sync",
    answer: [
      "Building reliable mobile apps starts with clear architecture:",
      "1. **Flutter vs React Native**: Choose **Flutter** when you want consistent custom UI/animations at 60/120fps and strong typing out of the box. Choose **React Native** if your team already ships React/TypeScript web apps and wants shared JS logic.",
      "2. **Offline-First & State**: Separate UI widgets from data repositories. Persist critical data locally (Hive/SQLite/AsyncStorage) and sync optimistically with retry queues when connectivity returns.",
      "3. **Firebase Rules**: Never leave Firestore in test mode; enforce `request.auth != null && request.auth.uid == userId` and validate field types in security rules.",
    ],
    followUps: [
      "How should I structure Riverpod or Zustand state in mobile?",
      "How do I debug slow mobile list scrolling?",
    ],
  },
  {
    domain: "DevOps",
    keywords: ["docker", "dockerfile", "kubernetes", "k8s", "ci/cd", "cicd", "github actions", "terraform", "deploy", "nginx", "container", "pod", "pipeline", "cloud", "aws"],
    title: "Containers, CI/CD Pipelines & Cloud Deployment",
    answer: [
      "Follow the Solupers DevOps rule: *automate anything you do twice*:",
      "1. **Multi-Stage Dockerfiles**: Build assets in a builder stage (`node:20-alpine` or `golang:alpine`) and copy only the compiled output into a minimal runtime image (`nginx:alpine` or distroless) running as a non-root user.",
      "2. **CI/CD Gates**: On every Pull Request, run `lint -> unit tests -> production build` automatically before allowing merges. Keep secrets in GitHub/Cloud secret managers, never in images.",
      "3. **Kubernetes Basics**: Master `Deployment` (replicas & rolling updates), `Service` (stable internal DNS), `Ingress` (TLS routing), and readiness/liveness probes before adding complex service meshes.",
    ],
    followUps: [
      "Give me a checklist for a production Dockerfile",
      "How do I manage environment variables safely across staging and prod?",
    ],
  },
  {
    domain: "Security",
    keywords: ["jwt", "oauth", "auth", "authentication", "xss", "csrf", "sqli", "owasp", "security", "encryption", "hash", "bcrypt", "argon2", "pen test", "pentest", "vulnerability", "token", "rbac"],
    title: "Application Security, Auth Flows & OWASP Hardening",
    answer: [
      "Security must be baked in from day one, not bolted on at launch:",
      "1. **Tokens & Sessions**: Prefer `HttpOnly`, `Secure`, `SameSite=Lax` cookies over `localStorage` for session/refresh tokens to protect against XSS token theft. Keep access tokens short-lived (5–15 min).",
      "2. **OAuth 2.0**: For SPAs and mobile apps, always use **Authorization Code flow with PKCE**—never the deprecated Implicit flow.",
      "3. **Pre-Launch Audit Checklist**: Parameterize every DB query, validate & sanitize all inputs server-side, enforce RBAC on every endpoint (not just UI), add rate limiting on auth routes, and rotate any accidentally committed `.env` secrets.",
    ],
    followUps: [
      "How do I prevent Broken Object Level Authorization (IDOR)?",
      "How should I hash passwords and store API keys?",
    ],
  },
  {
    domain: "Design",
    keywords: ["figma", "design", "ui", "ux", "token", "color", "font", "typography", "prototype", "prototyping", "motion", "brand", "layout", "theme", "wireframe"],
    title: "Design Systems, Tokens & Smooth Dev Handoff",
    answer: [
      "Great design makes complex engineering feel effortless:",
      "1. **Semantic Design Tokens**: Name Figma variables by *purpose* (`surface-primary`, `text-muted`, `accent-primary`) rather than raw hex codes so Light, Dark, and Bot themes map cleanly to Tailwind classes.",
      "2. **Auto Layout & Edge Cases**: Build components with Auto Layout and always design the **empty state, loading skeleton, error state, and long-text truncation**—not just the happy path.",
      "3. **Visual Hierarchy**: Stick to a 4px/8px spacing grid, maintain >= 4.5:1 text contrast (WCAG AA), and limit accent colors so primary CTAs stand out immediately.",
    ],
    followUps: [
      "How do I keep Figma tokens synced with Tailwind CSS?",
      "What are the most common UX mistakes in developer portfolios?",
    ],
  },
  {
    domain: "Business & Strategy",
    keywords: ["hackathon", "mvp", "pitch", "strategy", "startup", "product", "team", "roadmap", "growth", "partnership", "management", "scope", "idea"],
    title: "MVP Scoping, Hackathon Execution & Team Strategy",
    answer: [
      "Execution beats raw complexity—especially in hackathons and club builds:",
      "1. **Ruthless MVP Scoping**: Pick **one** high-impact user journey and make it work end-to-end with real data. Cut secondary dashboards or settings until the core loop shines.",
      "2. **Divide by Interfaces**: Agree on the API contract in the first 60 minutes so Frontend, Backend, AI, and Design work in parallel without blocking each other.",
      "3. **Winning Pitch Formula**: Start with a concrete 15-second problem hook -> show a live working demo (not slides) -> explain technical differentiation -> close with measurable impact.",
    ],
    followUps: [
      "How do we structure a 24-hour hackathon timeline?",
      "How should we present architecture decisions to judges?",
    ],
  },
];
