// API contract the web app codes against.
//
// GUESS: the backend (richardtanu/initsaja-be) is being built in parallel and
// has not published its API yet. Every shape below is our best guess from the
// design doc and must be checked against the Go handlers once they exist.
// docs/API_CONTRACT.md lists the endpoints in one place.

export const DEPARTMENTS = ['pos', 'operations', 'hr', 'finance', 'marketing'] as const
export type Department = (typeof DEPARTMENTS)[number]

export const DEPARTMENT_LABELS: Record<Department, string> = {
  pos: 'POS',
  operations: 'Operations',
  hr: 'HR',
  finance: 'Finance',
  marketing: 'Marketing',
}

/** How each department's data gets in, per the design doc. */
export const DEPARTMENT_SOURCES: Record<Department, string> = {
  pos: 'Mille POS API',
  operations: 'Database sync',
  hr: 'Sheet upload',
  finance: 'Sheet upload',
  marketing: 'Screenshot upload',
}

export type Role = 'owner' | 'admin' | 'department_head' | 'viewer'

export interface Tenant {
  id: string
  name: string
}

export interface User {
  id: string
  name: string
  email: string
  role: Role
  /** GUESS: department heads only see their own departments. */
  departments: Department[]
  tenant: Tenant
}

// ---- Auth ----------------------------------------------------------------

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  /** GUESS: a bearer token (JWT). Could become an httpOnly cookie instead. */
  token: string
  user: User
}

// ---- Dashboard -------------------------------------------------------------

export interface Metric {
  key: string
  label: string
  value: number
  unit?: 'IDR' | '%' | 'count' | 'hours'
  /** Change versus the previous period, in percent. */
  changePct?: number
}

export type DepartmentStatus = 'ok' | 'attention' | 'no_data'

export interface DepartmentSummary {
  department: Department
  status: DepartmentStatus
  headline: string
  metrics: Metric[]
  lastDataAt?: string
}

export interface DashboardSummary {
  generatedAt: string
  /** The agent's written summary across departments. */
  aiSummary: string
  departments: DepartmentSummary[]
  openAlerts: number
}

export interface SeriesPoint {
  date: string
  value: number
}

export interface DepartmentDetail {
  department: Department
  metrics: Metric[]
  /** Main trend chart for the department, e.g. daily revenue for POS. */
  series: { key: string; label: string; unit?: Metric['unit']; points: SeriesPoint[] }
}

// ---- Uploads (signed URLs) ------------------------------------------------

export type UploadStatus =
  | 'pending' // signed URL issued, file not yet in storage
  | 'uploaded' // file is in storage, waiting for the worker
  | 'processing' // worker is parsing it
  | 'needs_review' // e.g. screenshot numbers waiting for a person to confirm
  | 'parsed'
  | 'failed'

export interface Upload {
  id: string
  department: Department
  filename: string
  contentType: string
  size: number
  status: UploadStatus
  error?: string
  createdAt: string
}

export interface SignUploadRequest {
  department: Department
  filename: string
  contentType: string
  size: number
}

export interface SignUploadResponse {
  upload: Upload
  /** Pre-signed S3-compatible URL. The browser sends the file straight there. */
  url: string
  method: 'PUT'
  headers: Record<string, string>
  expiresAt: string
}

// ---- Agent analysis --------------------------------------------------------

export type Severity = 'info' | 'warning' | 'critical'
export type FindingStatus = 'open' | 'acknowledged' | 'resolved'

export interface Evidence {
  /** The query or tool call the agent used, so users can check it. */
  query: string
  numbers: { label: string; value: string }[]
}

export interface Finding {
  id: string
  runId: string
  departments: Department[]
  severity: Severity
  title: string
  summary: string
  evidence: Evidence
  suggestedAction?: string
  status: FindingStatus
  createdAt: string
}

export type RunTrigger = 'scheduled' | 'new_data' | 'on_demand'
export type RunStatus = 'queued' | 'running' | 'succeeded' | 'failed'

export interface AgentRun {
  id: string
  trigger: RunTrigger
  status: RunStatus
  title: string
  startedAt: string
  finishedAt?: string
  /** The written report, as Markdown. */
  report?: string
  findingIds: string[]
}

export interface FindingFilter {
  severity?: Severity
  department?: Department
  status?: FindingStatus
}
