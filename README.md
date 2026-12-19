# initsaja web

React web app for **initsaja**: one dashboard across POS, Operations, HR, Finance and
Marketing, with findings, alerts and reports from a Claude agent that runs in the Go
backend ([initsaja-be](https://github.com/richardtanu/initsaja-be)).

The app works on its own with built-in sample data (mock mode), so you can run it
before the backend is up. Switch one setting to talk to the real Go API.

---

## Contents

1. [Prerequisites](#1-prerequisites)
2. [Get the code](#2-get-the-code)
3. [Run with sample data](#3-run-with-sample-data-mock-mode)
4. [Run against the real backend](#4-run-against-the-real-backend)
5. [Environment variables](#5-environment-variables)
6. [Scripts](#6-scripts)
7. [Screens](#7-screens)
8. [How file uploads work](#8-how-file-uploads-work)
9. [Project structure](#9-project-structure)
10. [Deploy](#10-deploy)
11. [Troubleshooting](#11-troubleshooting)
12. [What's not built yet](#12-whats-not-built-yet)

---

## 1. Prerequisites

| Tool | Version | Check |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) | 22 LTS or newer | `node -v` |
| npm | comes with Node (10+) | `npm -v` |
| Git | any recent | `git --version` |
| Docker (optional) | for the backend stack or the production image | `docker -v` |

## 2. Get the code

```bash
git clone https://github.com/richardtanu/initsaja-fe.git
cd initsaja-fe
# Until PR #1 is merged, the code is on this branch:
git checkout claude/project-thread-r1r5mf
npm install
```

## 3. Run with sample data (mock mode)

```bash
npm run dev
```

Open http://localhost:5173 and sign in with **any email** and password **`demo1234`**.

Everything you see is made-up sample data from `src/api/mockData.ts`. A yellow bar at
the top says "Mock data". Uploads, acknowledging findings and "Run analysis now" all
work, but only in memory: a page reload resets them.

## 4. Run against the real backend

1. Start the backend stack from the
   [initsaja-be](https://github.com/richardtanu/initsaja-be) repo (see its README).
   With its `docker compose`, the API is on `http://localhost:8080` and S3-compatible
   storage on `http://localhost:8333`, with CORS already allowing `http://localhost:5173`.
2. In this repo, create `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

   and set:

   ```
   VITE_API_MODE=http
   VITE_API_BASE_URL=/api/v1
   VITE_PROXY_TARGET=http://localhost:8080
   ```

3. Restart `npm run dev`. The dev server forwards `/api/*` to the backend, so the
   browser sees one origin and no CORS setup is needed for the API.
4. Create an account with the backend's signup endpoint (the UI has no signup page yet):

   ```bash
   curl -X POST http://localhost:8080/api/v1/auth/signup \
     -H 'Content-Type: application/json' \
     -d '{"companyName":"My Company","name":"Me","email":"me@example.com","password":"change-me-123"}'
   ```

   Then sign in at http://localhost:5173 with that email and password.

The endpoints the app calls are listed in [docs/API_CONTRACT.md](docs/API_CONTRACT.md).
The backend's `docs/api.md` is the source of truth.

## 5. Environment variables

Vite reads these at **build time** from `.env`, `.env.local` or the shell. Only
variables starting with `VITE_` reach the browser, so never put secrets in them.

| Variable | Default | What it does |
| --- | --- | --- |
| `VITE_API_MODE` | `mock` | `mock` = built-in sample data. `http` = call the Go API. |
| `VITE_API_BASE_URL` | `/api/v1` | Where the API lives. Relative (`/api/v1`) when a proxy serves it on the same origin; full URL (`https://api.example.com/api/v1`) otherwise, and then the backend must allow your web origin in CORS. |
| `VITE_PROXY_TARGET` | `http://localhost:8080` | Dev server only: where `npm run dev` forwards `/api/*`. |

The production Docker image also reads `API_UPSTREAM` at **run time** (see [Deploy](#10-deploy)).

## 6. Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload on http://localhost:5173 |
| `npm test` | Unit and UI tests (Vitest + Testing Library) |
| `npm run typecheck` | TypeScript check only |
| `npm run lint` | Lint with oxlint |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run preview` | Serve the built `dist/` on http://localhost:4173 |

## 7. Screens

| Screen | Path | What it shows |
| --- | --- | --- |
| Login | `/login` | Email and password; stores the bearer token in `localStorage` |
| Home | `/` | The agent's AI summary, one card per department, top open findings |
| Department | `/departments/:dept` | Metrics, 30-day trend chart, findings for that department (`pos`, `operations`, `hr`, `finance`, `marketing`) |
| Data uploads | `/uploads` | Drag-and-drop upload per department, progress, live processing status |
| AI analysis & alerts | `/analysis` | Findings with filters, the numbers behind each one, acknowledge/resolve, agent reports, "Run analysis now" |

A department head only sees the departments on their account; the owner and admins see all.

## 8. How file uploads work

Files never pass through the Go API. They go straight to object storage:

1. The app asks `POST /uploads` with the department, file name, type and size.
   The API records a `pending` upload and returns a short-lived signed `PUT` URL.
2. The browser `PUT`s the file to that URL (progress bar comes from this step).
3. The app calls `POST /uploads/{id}/complete`; the backend queues a parse job.
4. The list polls every 1.5 s while anything is `pending`, `uploaded` or `processing`,
   until it becomes `parsed` (Ready), `needs_review` or `failed`.

Accepted files: `.csv`/`.xlsx` for POS and Operations (manual fallback), `.csv`/`.xlsx`/`.xls`
for HR and Finance, `.png`/`.jpg`/`.jpeg`/`.webp` for Marketing screenshots. Limit 50 MB.
In production, the storage bucket's CORS must allow `PUT` from the web app's origin.

## 9. Project structure

```
.
├── docs/API_CONTRACT.md      Endpoints the app calls (summary of initsaja-be docs/api.md)
├── src/
│   ├── api/
│   │   ├── types.ts          Shared types: User, Upload, Finding, AgentRun, ...
│   │   ├── client.ts         Api interface + real HTTP client (fetch, XHR for uploads)
│   │   ├── mock.ts           In-memory mock implementation of the same interface
│   │   ├── mockData.ts       Sample data for mock mode
│   │   └── index.ts          Picks mock or http from VITE_API_MODE
│   ├── auth/                 Auth context (login/logout/me) and the route guard
│   ├── components/           Layout, finding card, small UI pieces
│   ├── lib/                  Number/date formatting, signed-upload helper
│   ├── pages/                One file per screen
│   ├── App.tsx               Routes and providers
│   └── main.tsx              Entry point
├── Dockerfile                Production image (build, then nginx)
├── nginx.conf.template       nginx: serves the app, proxies /api to API_UPSTREAM
├── vercel.json               SPA routing for Vercel
└── vite.config.ts            Vite, Tailwind, dev proxy, Vitest
```

Stack: Vite, React 19, TypeScript, Tailwind CSS 4, TanStack Query, React Router,
Recharts, react-markdown, Vitest.

To add a new API call: add the type in `types.ts`, the method to the `Api` interface and
HTTP client in `client.ts`, a fake version in `mock.ts`, then use it with `useQuery` in a page.

## 10. Deploy

### Vercel

1. Import the repo in Vercel. It detects Vite: build command `npm run build`,
   output directory `dist`. `vercel.json` already sends every path to `index.html`.
2. Set environment variables in the Vercel project:
   - Demo with sample data: `VITE_API_MODE=mock` (or leave it unset).
   - Real backend: `VITE_API_MODE=http` and `VITE_API_BASE_URL=https://<your-api-host>/api/v1`.
     Add the Vercel domain to the backend's allowed CORS origins and to the storage bucket's CORS.
3. Redeploy after changing variables, since they are baked in at build time.

### Docker (any container host)

```bash
docker build -t initsaja-fe .
docker run -p 8081:80 -e API_UPSTREAM=http://<api-host>:8080 initsaja-fe
```

The image builds in `http` mode with `VITE_API_BASE_URL=/api/v1`, and nginx forwards
`/api/*` to `API_UPSTREAM`, so the browser needs no CORS for the API. For a mock-data
image: `docker build --build-arg VITE_API_MODE=mock -t initsaja-fe .`

## 11. Troubleshooting

| Problem | Fix |
| --- | --- |
| "Wrong email or password" in mock mode | The password is `demo1234`. |
| Blank page or 404 after refreshing a deep link in production | The host must serve `index.html` for unknown paths (`vercel.json` and the nginx config do this). |
| API calls fail with 404 or connection refused in dev | Check the backend is on `VITE_PROXY_TARGET`, and restart `npm run dev` after editing `.env.local`. |
| Upload stuck at 0% or fails with a network error | Storage CORS doesn't allow `PUT` from your origin, or the signed URL expired. |
| Upload says "409" on complete | The file didn't reach storage, or its size differs from what was declared. Try again. |
| Changed `.env.local` but nothing changed | Vite reads env at startup: restart the dev server or rebuild. |

## 12. What's not built yet

- Ask (chat with the agent)
- Signup page, users and roles, settings, billing
- Data sources: Mille POS and Operations DB connections, sheet column mapping, datasets view
- Screenshot review for Marketing numbers
- Mobile app (separate repo, [initsaja-mobile](https://github.com/richardtanu/initsaja-mobile))
