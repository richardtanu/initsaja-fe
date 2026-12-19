import type {
  AgentRun,
  DashboardSummary,
  Department,
  DepartmentDetail,
  Finding,
  FindingFilter,
  FindingStatus,
  LoginRequest,
  LoginResponse,
  SignUploadRequest,
  SignUploadResponse,
  Upload,
  User,
} from './types'

/** Everything the UI needs from the backend. Both the mock and HTTP clients implement it. */
export interface Api {
  login(req: LoginRequest): Promise<LoginResponse>
  me(): Promise<User>
  dashboard(): Promise<DashboardSummary>
  department(dept: Department): Promise<DepartmentDetail>
  listUploads(dept?: Department): Promise<Upload[]>
  signUpload(req: SignUploadRequest): Promise<SignUploadResponse>
  /** Sends the file bytes to the signed URL (straight to object storage). */
  putToSignedUrl(signed: SignUploadResponse, file: File, onProgress?: (pct: number) => void): Promise<void>
  completeUpload(id: string): Promise<Upload>
  listFindings(filter?: FindingFilter): Promise<Finding[]>
  updateFinding(id: string, status: FindingStatus): Promise<Finding>
  listRuns(): Promise<AgentRun[]>
  getRun(id: string): Promise<AgentRun>
  startRun(opts?: { question?: string; department?: Department }): Promise<AgentRun>
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const TOKEN_KEY = 'initsaja.token'
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

/** Real client for the Go backend. Endpoint paths are guesses; see docs/API_CONTRACT.md. */
export function createHttpApi(baseUrl: string): Api {
  async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers)
    if (init.body) headers.set('Content-Type', 'application/json')
    const token = tokenStore.get()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    const res = await fetch(baseUrl + path, { ...init, headers })
    if (!res.ok) {
      let msg = res.statusText
      try {
        const body = await res.json()
        msg = body.error ?? body.message ?? msg
      } catch {
        /* not JSON */
      }
      throw new ApiError(res.status, msg)
    }
    if (res.status === 204) return undefined as T
    return res.json() as Promise<T>
  }
  const json = (body: unknown) => JSON.stringify(body)

  return {
    login: (b) => req('/auth/login', { method: 'POST', body: json(b) }),
    me: () => req('/me'),
    dashboard: () => req('/dashboard'),
    department: (d) => req(`/departments/${d}`),
    listUploads: (d) => req(`/uploads${d ? `?department=${d}` : ''}`),
    signUpload: (b) => req('/uploads', { method: 'POST', body: json(b) }),
    putToSignedUrl: (signed, file, onProgress) =>
      new Promise((resolve, reject) => {
        // XHR rather than fetch so we can report upload progress.
        const xhr = new XMLHttpRequest()
        xhr.open(signed.method, signed.url)
        Object.entries(signed.headers).forEach(([k, v]) => xhr.setRequestHeader(k, v))
        xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100))
        xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new ApiError(xhr.status, 'Upload to storage failed')))
        xhr.onerror = () => reject(new ApiError(0, 'Network error while uploading'))
        xhr.send(file)
      }),
    completeUpload: (id) => req(`/uploads/${id}/complete`, { method: 'POST' }),
    listFindings: (f = {}) => {
      const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][])
      return req(`/findings${q.size ? `?${q}` : ''}`)
    },
    updateFinding: (id, status) => req(`/findings/${id}`, { method: 'PATCH', body: json({ status }) }),
    listRuns: () => req('/agent/runs'),
    getRun: (id) => req(`/agent/runs/${id}`),
    startRun: (opts = {}) => req('/agent/runs', { method: 'POST', body: json({ trigger: 'on_demand', ...opts }) }),
  }
}
