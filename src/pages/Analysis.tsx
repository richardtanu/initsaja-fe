import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import Markdown from 'react-markdown'
import { Link, useParams } from 'react-router'
import {
  api,
  DEPARTMENTS,
  DEPARTMENT_LABELS,
  type Department,
  type FindingFilter,
  type FindingStatus,
  type RunStatus,
  type RunTrigger,
  type Severity,
} from '../api'
import { FindingCard } from '../components/FindingCard'
import { Button, Card, ErrorNote, PageHeader, Pill } from '../components/ui'
import { formatDateTime } from '../lib/format'

const triggerLabel: Record<RunTrigger, string> = { scheduled: 'Scheduled', new_data: 'New data', on_demand: 'On demand' }
const runTone: Record<RunStatus, 'slate' | 'sky' | 'green' | 'red'> = { queued: 'slate', running: 'sky', succeeded: 'green', failed: 'red' }

export function AnalysisPage() {
  const { runId } = useParams()
  const qc = useQueryClient()
  const [filter, setFilter] = useState<FindingFilter>({ status: 'open' })

  const runs = useQuery({
    queryKey: ['runs'],
    queryFn: api.listRuns,
    refetchInterval: (q) => (q.state.data?.some((r) => r.status === 'queued' || r.status === 'running') ? 1500 : false),
  })
  const selectedId = runId ?? runs.data?.[0]?.id
  const run = useQuery({
    queryKey: ['run', selectedId],
    queryFn: () => api.getRun(selectedId!),
    enabled: !!selectedId,
    refetchInterval: (q) => (q.state.data?.status === 'running' || q.state.data?.status === 'queued' ? 1500 : false),
  })
  const findings = useQuery({ queryKey: ['findings', filter], queryFn: () => api.listFindings(filter) })

  const start = useMutation({
    mutationFn: () => api.startRun(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['runs'] }),
  })
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: FindingStatus }) => api.updateFinding(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['findings'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const select = 'rounded-lg border border-slate-300 px-2 py-1.5 text-sm'

  return (
    <>
      <PageHeader
        title="AI analysis & alerts"
        subtitle="Reports and findings from the Claude agent. Every finding shows the numbers it used."
        actions={
          <Button onClick={() => start.mutate()} disabled={start.isPending}>
            {start.isPending ? 'Starting…' : 'Run analysis now'}
          </Button>
        }
      />
      <ErrorNote error={start.error} />

      <section className="mb-10">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-lg font-semibold">Findings</h2>
          <select
            aria-label="Severity"
            className={select}
            value={filter.severity ?? ''}
            onChange={(e) => setFilter((f) => ({ ...f, severity: (e.target.value || undefined) as Severity | undefined }))}
          >
            <option value="">All severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </select>
          <select
            aria-label="Department"
            className={select}
            value={filter.department ?? ''}
            onChange={(e) => setFilter((f) => ({ ...f, department: (e.target.value || undefined) as Department | undefined }))}
          >
            <option value="">All departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>{DEPARTMENT_LABELS[d]}</option>
            ))}
          </select>
          <select
            aria-label="Status"
            className={select}
            value={filter.status ?? ''}
            onChange={(e) => setFilter((f) => ({ ...f, status: (e.target.value || undefined) as FindingStatus | undefined }))}
          >
            <option value="">Any status</option>
            <option value="open">Open</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
        <ErrorNote error={findings.error ?? setStatus.error} />
        <div className="space-y-3">
          {findings.data?.map((f) => (
            <FindingCard key={f.id} finding={f} onStatus={(status) => setStatus.mutate({ id: f.id, status })} />
          ))}
          {findings.data?.length === 0 && <p className="text-sm text-slate-500">No findings match these filters.</p>}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Reports</h2>
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <Card className="!p-2">
            <ul>
              {runs.data?.map((r) => (
                <li key={r.id}>
                  <Link
                    to={`/analysis/runs/${r.id}`}
                    className={`block rounded-lg px-3 py-2 text-sm ${r.id === selectedId ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-800">{r.title}</span>
                      <Pill tone={runTone[r.status]}>{r.status}</Pill>
                    </div>
                    <div className="text-xs text-slate-500">
                      {triggerLabel[r.trigger]} · {formatDateTime(r.startedAt ?? r.createdAt)}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <ErrorNote error={run.error} />
            {run.data?.status === 'running' || run.data?.status === 'queued' ? (
              <p className="text-slate-500">The agent is working on this report…</p>
            ) : run.data?.report ? (
              <div className="prose-report">
                <Markdown>{run.data.report}</Markdown>
              </div>
            ) : (
              run.data && <p className="text-slate-500">This run has no written report.</p>
            )}
          </Card>
        </div>
      </section>
    </>
  )
}
