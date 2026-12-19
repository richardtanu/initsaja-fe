import { useQuery } from '@tanstack/react-query'
import { Navigate, useParams } from 'react-router'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, DEPARTMENTS, DEPARTMENT_LABELS, DEPARTMENT_SOURCES, type Department } from '../api'
import { FindingCard } from '../components/FindingCard'
import { Card, ErrorNote, PageHeader } from '../components/ui'
import { formatChange, formatValue } from '../lib/format'

export function DepartmentPage() {
  const { dept } = useParams()
  const valid = DEPARTMENTS.includes(dept as Department)
  const d = dept as Department
  const detail = useQuery({ queryKey: ['department', d], queryFn: () => api.department(d), enabled: valid })
  const findings = useQuery({ queryKey: ['findings', { department: d }], queryFn: () => api.listFindings({ department: d }), enabled: valid })

  if (!valid) return <Navigate to="/" replace />

  return (
    <>
      <PageHeader title={DEPARTMENT_LABELS[d]} subtitle={`Source: ${DEPARTMENT_SOURCES[d]}`} />
      {detail.isPending && <p className="text-slate-500">Loading…</p>}
      <ErrorNote error={detail.error} />
      {detail.data && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {detail.data.metrics.map((m) => (
              <Card key={m.key}>
                <div className="text-sm text-slate-500">{m.label}</div>
                <div className="mt-1 text-2xl font-semibold text-slate-900">{formatValue(m.value, m.unit)}</div>
                {m.changePct !== undefined && (
                  <div className={`text-sm ${m.changePct < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatChange(m.changePct)} vs last period</div>
                )}
              </Card>
            ))}
          </div>
          <Card className="mb-8">
            <h2 className="mb-4 font-medium text-slate-800">{detail.data.series.label}, last 30 days</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={detail.data.series.points} margin={{ left: 8, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis tickFormatter={(v: number) => formatValue(v, detail.data.series.unit)} tick={{ fontSize: 12, fill: '#64748b' }} width={80} />
                  <Tooltip formatter={(v) => formatValue(Number(v), detail.data.series.unit)} />
                  <Area type="monotone" dataKey="value" stroke="#4f46e5" fill="#e0e7ff" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}
      <h2 className="mb-3 text-lg font-semibold">Findings for {DEPARTMENT_LABELS[d]}</h2>
      <div className="space-y-3">
        {findings.data?.map((f) => <FindingCard key={f.id} finding={f} />)}
        {findings.data?.length === 0 && <p className="text-sm text-slate-500">No findings for this department yet.</p>}
      </div>
    </>
  )
}
