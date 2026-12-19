import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api, DEPARTMENT_LABELS, DEPARTMENT_SOURCES, type DepartmentStatus } from '../api'
import { FindingCard } from '../components/FindingCard'
import { Card, ErrorNote, PageHeader, Pill } from '../components/ui'
import { formatChange, formatDateTime, formatValue } from '../lib/format'

const statusTone: Record<DepartmentStatus, 'green' | 'amber' | 'slate'> = { ok: 'green', attention: 'amber', no_data: 'slate' }
const statusLabel: Record<DepartmentStatus, string> = { ok: 'OK', attention: 'Needs attention', no_data: 'No recent data' }

export function HomePage() {
  const dash = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard })
  const top = useQuery({ queryKey: ['findings', { status: 'open' }], queryFn: () => api.listFindings({ status: 'open' }) })

  if (dash.isPending) return <p className="text-slate-500">Loading dashboard…</p>
  if (dash.error) return <ErrorNote error={dash.error} />
  const d = dash.data

  return (
    <>
      <PageHeader title="Today across the business" subtitle={`AI summary generated ${formatDateTime(d.generatedAt)}`} />

      <Card className="mb-6 border-indigo-200 bg-indigo-50/50">
        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-indigo-700">
          AI summary
          {d.openAlerts > 0 && <Pill tone="red">{d.openAlerts} open alerts</Pill>}
        </div>
        <p className="leading-relaxed text-slate-800">{d.aiSummary}</p>
      </Card>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {d.departments.map((dep) => (
          <Link key={dep.department} to={`/departments/${dep.department}`} className="block">
            <Card className="h-full transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-slate-900">{DEPARTMENT_LABELS[dep.department]}</h2>
                <Pill tone={statusTone[dep.status]}>{statusLabel[dep.status]}</Pill>
              </div>
              <p className="mt-1 text-sm text-slate-600">{dep.headline}</p>
              <dl className="mt-4 space-y-1.5">
                {dep.metrics.map((m) => (
                  <div key={m.key} className="flex items-baseline justify-between text-sm">
                    <dt className="text-slate-500">{m.label}</dt>
                    <dd className="font-medium text-slate-900">
                      {formatValue(m.value, m.unit)}
                      {m.changePct !== undefined && (
                        <span className={`ml-2 text-xs ${m.changePct < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatChange(m.changePct)}</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-slate-400">
                {DEPARTMENT_SOURCES[dep.department]}
                {dep.lastDataAt && ` · data from ${formatDateTime(dep.lastDataAt)}`}
              </p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Top findings</h2>
        <Link to="/analysis" className="text-sm text-indigo-600 hover:underline">See all</Link>
      </div>
      {top.error && <ErrorNote error={top.error} />}
      <div className="space-y-3">
        {top.data?.slice(0, 5).map((f) => <FindingCard key={f.id} finding={f} />)}
        {top.data?.length === 0 && <p className="text-sm text-slate-500">No open findings. Nice.</p>}
      </div>
    </>
  )
}
