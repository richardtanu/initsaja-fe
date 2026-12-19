# API contract

The source of truth is `docs/api.md` in [initsaja-be](https://github.com/richardtanu/initsaja-be).
This file is the web app's summary of it, synced on 2026-12-19. The TypeScript shapes live in
[`src/api/types.ts`](../src/api/types.ts); the HTTP client is in
[`src/api/client.ts`](../src/api/client.ts).

Base URL: `/api/v1`. All calls except login send `Authorization: Bearer <token>`.
Every response is scoped to the signed-in user's tenant by the backend.
Errors return a non-2xx status with `{ "error": "message" }`.

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/auth/signup` | `{ companyName, name, email, password }` | `{ token, expiresAt, user }` (not used by the UI yet) |
| POST | `/auth/login` | `{ email, password }` | `{ token, expiresAt, user }` |
| GET | `/me` | | `User` |
| GET | `/dashboard` | | `DashboardSummary` (AI summary + one card per department) |
| GET | `/departments/{pos\|operations\|hr\|finance\|marketing}` | | `DepartmentDetail` (metrics + 30-day series) |
| GET | `/uploads?department=` | | `Upload[]` |
| POST | `/uploads` | `{ department, filename, contentType, size }` | `{ upload, url, method: "PUT", headers, expiresAt }` |
| PUT | *signed URL* | file bytes | (object storage, not the API) |
| POST | `/uploads/{id}/complete` | | `Upload` with status `uploaded`; the worker then moves it to `processing` → `parsed` / `needs_review` / `failed` |
| GET | `/findings?severity=&department=&status=` | | `Finding[]` |
| PATCH | `/findings/{id}` | `{ status: "acknowledged" \| "resolved" }` | `Finding` |
| GET | `/agent/runs?limit=` | | `AgentRun[]` without `report` |
| GET | `/agent/runs/{id}` | | `AgentRun` with `report` (Markdown) |
| POST | `/agent/runs` | `{ trigger?: "on_demand", question?, department?, datasetIds? }` | 202 `AgentRun` (status `queued`) |

Also in the backend, not used by the UI yet: `GET /departments`, `GET /uploads/{id}`,
`GET /datasets?department=`, `GET /datasets/{id}`, `GET /datasets/{id}/rows`, `GET /connectors`,
`GET/POST /users`.

## Signed upload flow

1. Browser asks `POST /uploads`; the API records a `pending` upload and returns a pre-signed S3/R2/MinIO `PUT` URL.
2. Browser `PUT`s the file straight to storage (the Go API never handles the bytes).
3. Browser calls `POST /uploads/{id}/complete`; the API queues a parse job.
4. The UI polls `GET /uploads` while any upload is `pending`, `uploaded` or `processing`.

The storage bucket needs CORS that allows `PUT` from the web app's origin.

`POST /uploads/{id}/complete` returns 409 if the file is not in storage yet or its size differs.
Locally, `docker compose` in initsaja-be serves the API on `localhost:8080` and S3 on
`localhost:8333`, with CORS for `localhost:5173`.

## Notes

- An alert is a finding with severity `warning` or `critical`.
- Dashboard and department metrics are generic for now (dataset counts, rows, open findings)
  until sheet columns are mapped to business metrics; the only unit used today is `count`.
- Upload size limit: 50 MB, matching the backend default.
- Still open: token in `localStorage` vs an httpOnly cookie, and polling vs server-sent events.
