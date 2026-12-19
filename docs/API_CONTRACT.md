# API contract (draft, guessed)

The web app codes against these endpoints. **They are guesses** made before the Go
backend (`initsaja-be`) published its API. The TypeScript shapes live in
[`src/api/types.ts`](../src/api/types.ts); the HTTP client is in
[`src/api/client.ts`](../src/api/client.ts). When the backend's real routes exist,
change the client and types to match, then delete this note.

Base URL: `/api/v1`. All calls except login send `Authorization: Bearer <token>`.
Every response is scoped to the signed-in user's tenant by the backend.
Errors return a non-2xx status with `{ "error": "message" }`.

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/auth/login` | `{ email, password }` | `{ token, user }` |
| GET | `/me` | | `User` |
| GET | `/dashboard` | | `DashboardSummary` (AI summary + one card per department) |
| GET | `/departments/{pos\|operations\|hr\|finance\|marketing}` | | `DepartmentDetail` (metrics + 30-day series) |
| GET | `/uploads?department=` | | `Upload[]` |
| POST | `/uploads` | `{ department, filename, contentType, size }` | `{ upload, url, method: "PUT", headers, expiresAt }` |
| PUT | *signed URL* | file bytes | (object storage, not the API) |
| POST | `/uploads/{id}/complete` | | `Upload` with status `uploaded`; the worker then moves it to `processing` → `parsed` / `needs_review` / `failed` |
| GET | `/findings?severity=&department=&status=` | | `Finding[]` |
| PATCH | `/findings/{id}` | `{ status: "acknowledged" \| "resolved" }` | `Finding` |
| GET | `/agent/runs` | | `AgentRun[]` |
| GET | `/agent/runs/{id}` | | `AgentRun` with `report` (Markdown) |
| POST | `/agent/runs` | `{ trigger: "on_demand" }` | `AgentRun` (status `queued` or `running`) |

## Signed upload flow

1. Browser asks `POST /uploads`; the API records a `pending` upload and returns a pre-signed S3/R2/MinIO `PUT` URL.
2. Browser `PUT`s the file straight to storage (the Go API never handles the bytes).
3. Browser calls `POST /uploads/{id}/complete`; the API queues a parse job.
4. The UI polls `GET /uploads` while any upload is `pending`, `uploaded` or `processing`.

The storage bucket needs CORS that allows `PUT` from the web app's origin.

## Open points to settle with the backend

- Token in `localStorage` vs an httpOnly session cookie (cookie is safer; needs CSRF handling).
- Whether alerts are separate from findings (here, an alert is a finding with severity `warning` or `critical`).
- Polling vs server-sent events for upload and run status.
- Upload size limit: 50 MB, matching the backend default.
