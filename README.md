# initsaja web

React web app for initsaja: one dashboard across POS, Operations, HR, Finance and
Marketing, with analysis and alerts from a Claude agent that runs in the Go
backend ([initsaja-be](https://github.com/richardtanu/initsaja-be)).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173, mock API, password demo1234
npm test           # vitest
npm run build      # type-check and build to dist/
```

## Deploy to Vercel

`vercel.json` sets the Vite build and sends every path to `index.html`, so links like
`/departments/pos` load directly. Import this repo at https://vercel.com/new and keep the
defaults. With no environment variables the deploy runs on the mock API (password `demo1234`).
Once the Go backend is hosted, set `VITE_API_MODE=http` and `VITE_API_BASE_URL` to its
public `/api/v1` URL in the Vercel project settings, then redeploy.

## Mock vs real backend

By default the app uses an in-browser mock (`src/api/mock.ts`) so it works before
the backend exists. To call the Go API instead, copy `.env.example` to `.env.local` and set:

```
VITE_API_MODE=http
VITE_API_BASE_URL=/api/v1
VITE_PROXY_TARGET=http://localhost:8080
```

The endpoints the app expects are in [docs/API_CONTRACT.md](docs/API_CONTRACT.md).
They are guesses until the backend publishes its routes.

## What's here

| Screen | Path | Notes |
| --- | --- | --- |
| Login | `/login` | Bearer token from `POST /auth/login` |
| Home | `/` | AI summary, one card per department, top open findings |
| Department | `/departments/:dept` | Metrics, 30-day trend chart, findings for that department |
| Data uploads | `/uploads` | Drag-and-drop, signed-URL upload straight to object storage, live status |
| AI analysis & alerts | `/analysis` | Findings with filters and evidence, agent reports, "Run analysis now" |

Not yet built: the Ask chat, data source connections (Mille POS, Operations DB),
column mapping for sheets, screenshot review, settings and roles.

## Layout

```
src/api/        types, HTTP client, mock client and mock data
src/auth/       auth context and route guard
src/components/ layout and shared UI
src/lib/        formatting and the signed-upload helper
src/pages/      one file per screen
```

## Docker

```bash
docker build -t initsaja-fe .
docker run -p 8081:80 -e API_UPSTREAM=http://api:8080 initsaja-fe
```
