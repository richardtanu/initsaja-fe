import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type DragEvent } from 'react'
import { api, DEPARTMENTS, DEPARTMENT_LABELS, type Department, type UploadStatus } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Card, ErrorNote, PageHeader, Pill } from '../components/ui'
import { formatBytes, formatDateTime } from '../lib/format'
import { ACCEPTED_TYPES, uploadFile, validateFile } from '../lib/upload'

const statusTone: Record<UploadStatus, 'slate' | 'sky' | 'amber' | 'green' | 'red'> = {
  pending: 'slate',
  uploaded: 'sky',
  processing: 'sky',
  needs_review: 'amber',
  parsed: 'green',
  failed: 'red',
}
const statusLabel: Record<UploadStatus, string> = {
  pending: 'Uploading',
  uploaded: 'Queued',
  processing: 'Processing',
  needs_review: 'Needs review',
  parsed: 'Ready',
  failed: 'Failed',
}
const inFlight: UploadStatus[] = ['pending', 'uploaded', 'processing']

interface Progress {
  name: string
  pct: number
  error?: string
}

export function UploadsPage() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const allowed = DEPARTMENTS.filter((d) => user?.departments.includes(d))
  const [dept, setDept] = useState<Department>(allowed.includes('finance') ? 'finance' : allowed[0])
  const [progress, setProgress] = useState<Progress[]>([])
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const uploads = useQuery({
    queryKey: ['uploads'],
    queryFn: () => api.listUploads(),
    // Poll while the worker is still handling something.
    refetchInterval: (q) => (q.state.data?.some((u) => inFlight.includes(u.status)) ? 1500 : false),
  })

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return
    const list = Array.from(files)
    setProgress(list.map((f) => ({ name: f.name, pct: 0, error: validateFile(dept, f) ?? undefined })))
    await Promise.all(
      list.map(async (file, i) => {
        if (validateFile(dept, file)) return
        const set = (p: Partial<Progress>) => setProgress((prev) => prev.map((x, j) => (j === i ? { ...x, ...p } : x)))
        try {
          await uploadFile(api, dept, file, (pct) => set({ pct }))
          set({ pct: 100 })
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Upload failed' })
        }
        qc.invalidateQueries({ queryKey: ['uploads'] })
      }),
    )
    if (inputRef.current) inputRef.current.value = ''
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  return (
    <>
      <PageHeader title="Data uploads" subtitle="Files go straight to secure storage, then the worker reads them into your data." />
      <Card className="mb-8">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <label className="text-sm text-slate-700" htmlFor="dept">Department</label>
          <select
            id="dept"
            value={dept}
            onChange={(e) => setDept(e.target.value as Department)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            {allowed.map((d) => (
              <option key={d} value={d}>{DEPARTMENT_LABELS[d]}</option>
            ))}
          </select>
          <span className="text-xs text-slate-500">Accepts {ACCEPTED_TYPES[dept].join(', ')}</span>
        </div>
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
            dragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300'
          }`}
        >
          <p className="text-slate-700">Drag files here, or</p>
          <label className="mt-2 cursor-pointer rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            Choose files
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={ACCEPTED_TYPES[dept].join(',')}
              className="sr-only"
              data-testid="file-input"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </label>
          {dept === 'marketing' && (
            <p className="mt-3 max-w-md text-xs text-slate-500">Claude reads the numbers from screenshots. You confirm them before the agent uses them.</p>
          )}
        </div>
        {progress.length > 0 && (
          <ul className="mt-4 space-y-2">
            {progress.map((p) => (
              <li key={p.name} className="text-sm">
                <div className="flex justify-between">
                  <span className="truncate text-slate-700">{p.name}</span>
                  <span className={p.error ? 'text-red-600' : 'text-slate-500'}>{p.error ? 'Error' : `${p.pct}%`}</span>
                </div>
                {p.error ? (
                  <p className="text-xs text-red-600">{p.error}</p>
                ) : (
                  <div className="mt-1 h-1.5 rounded bg-slate-100">
                    <div className="h-1.5 rounded bg-indigo-500 transition-all" style={{ width: `${p.pct}%` }} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <h2 className="mb-3 text-lg font-semibold">Recent uploads</h2>
      <ErrorNote error={uploads.error} />
      <Card className="overflow-x-auto !p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-2">File</th>
              <th className="px-4 py-2">Department</th>
              <th className="px-4 py-2">Size</th>
              <th className="px-4 py-2">Uploaded</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {uploads.data?.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2 font-medium text-slate-800">{u.filename}</td>
                <td className="px-4 py-2">{DEPARTMENT_LABELS[u.department]}</td>
                <td className="px-4 py-2 text-slate-500">{formatBytes(u.size)}</td>
                <td className="px-4 py-2 text-slate-500">{formatDateTime(u.createdAt)}</td>
                <td className="px-4 py-2">
                  <Pill tone={statusTone[u.status]}>{statusLabel[u.status]}</Pill>
                  {u.error && <div className="text-xs text-red-600">{u.error}</div>}
                </td>
              </tr>
            ))}
            {uploads.data?.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">No uploads yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </>
  )
}
