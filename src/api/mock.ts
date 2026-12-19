// In-browser mock of the backend, used until initsaja-be is ready.
// It keeps state in memory for the page session, and the login token in localStorage.
import { ApiError, tokenStore, type Api } from './client'
import {
  MOCK_PASSWORD,
  mockDashboard,
  mockDepartmentDetail,
  mockFindings,
  mockRuns,
  mockUploads,
  mockUser,
} from './mockData'
import type { AgentRun, Finding, Upload } from './types'

const MOCK_TOKEN = 'mock-token'

export function createMockApi(opts: { latencyMs?: number } = {}): Api {
  const latency = opts.latencyMs ?? 250
  const wait = <T>(v: T): Promise<T> => new Promise((r) => setTimeout(() => r(structuredClone(v)), latency))
  const findings: Finding[] = structuredClone(mockFindings)
  const runs: AgentRun[] = structuredClone(mockRuns)
  const uploads: Upload[] = structuredClone(mockUploads)
  let seq = 100

  const requireAuth = () => {
    if (tokenStore.get() !== MOCK_TOKEN) throw new ApiError(401, 'Not signed in')
  }

  return {
    async login({ email, password }) {
      await wait(null)
      if (!email.includes('@') || password !== MOCK_PASSWORD) {
        throw new ApiError(401, 'Wrong email or password')
      }
      return { token: MOCK_TOKEN, expiresAt: new Date(Date.now() + 86_400_000).toISOString(), user: { ...mockUser, email } }
    },
    async me() {
      requireAuth()
      return wait(mockUser)
    },
    async dashboard() {
      requireAuth()
      return wait({ ...mockDashboard, openAlerts: findings.filter((f) => f.status === 'open' && f.severity !== 'info').length })
    },
    async department(d) {
      requireAuth()
      return wait(mockDepartmentDetail(d))
    },
    async listUploads(d) {
      requireAuth()
      return wait(uploads.filter((u) => !d || u.department === d).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
    },
    async signUpload(req) {
      requireAuth()
      const now = new Date().toISOString()
      const upload: Upload = { id: `upl_${++seq}`, userId: mockUser.id, ...req, status: 'pending', datasetIds: [], createdAt: now, updatedAt: now }
      uploads.push(upload)
      return wait({
        upload,
        url: `https://storage.mock.invalid/${upload.id}?signature=mock`,
        method: 'PUT' as const,
        headers: { 'Content-Type': req.contentType },
        expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      })
    },
    async putToSignedUrl(_signed, _file, onProgress) {
      // Simulate the browser sending the file to storage.
      for (const pct of [10, 35, 60, 85, 100]) {
        await new Promise((r) => setTimeout(r, latency / 2))
        onProgress?.(pct)
      }
    },
    async completeUpload(id) {
      requireAuth()
      const u = uploads.find((x) => x.id === id)
      if (!u) throw new ApiError(404, 'Upload not found')
      u.status = 'uploaded'
      // Simulate the worker picking it up.
      setTimeout(() => (u.status = 'processing'), 1500)
      setTimeout(() => (u.status = u.contentType.startsWith('image/') ? 'needs_review' : 'parsed'), 4000)
      return wait(u)
    },
    async listFindings(filter = {}) {
      requireAuth()
      return wait(
        findings
          .filter((f) => !filter.severity || f.severity === filter.severity)
          .filter((f) => !filter.department || f.departments.includes(filter.department))
          .filter((f) => !filter.status || f.status === filter.status)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      )
    },
    async updateFinding(id, status) {
      requireAuth()
      const f = findings.find((x) => x.id === id)
      if (!f) throw new ApiError(404, 'Finding not found')
      f.status = status
      return wait(f)
    },
    async listRuns() {
      requireAuth()
      return wait([...runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(({ report: _report, ...r }) => r))
    },
    async getRun(id) {
      requireAuth()
      const r = runs.find((x) => x.id === id)
      if (!r) throw new ApiError(404, 'Run not found')
      return wait(r)
    },
    async startRun(opts = {}) {
      requireAuth()
      const now = new Date().toISOString()
      const run: AgentRun = {
        id: `run_${++seq}`,
        requestedBy: mockUser.id,
        trigger: 'on_demand',
        status: 'queued',
        title: 'On-demand analysis',
        ...opts,
        datasetIds: [],
        inputTokens: 0,
        outputTokens: 0,
        createdAt: now,
        startedAt: null,
        finishedAt: null,
        findingIds: [],
      }
      setTimeout(() => {
        run.status = 'running'
        run.startedAt = new Date().toISOString()
      }, 800)
      runs.push(run)
      setTimeout(() => {
        run.status = 'succeeded'
        run.finishedAt = new Date().toISOString()
        run.report = '## On-demand analysis\n\nNo new issues since the last daily report. (Mock result.)'
      }, 3000)
      return wait(run)
    },
  }
}
