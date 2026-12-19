import { useState } from 'react'
import { DEPARTMENT_LABELS, type Finding, type FindingStatus } from '../api'
import { formatDateTime } from '../lib/format'
import { Button, Pill, SeverityBadge } from './ui'

export function FindingCard({
  finding,
  onStatus,
  compact = false,
}: {
  finding: Finding
  onStatus?: (status: FindingStatus) => void
  compact?: boolean
}) {
  const [open, setOpen] = useState(false)
  const f = finding
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={f.severity} />
        {f.departments.map((d) => (
          <Pill key={d}>{DEPARTMENT_LABELS[d]}</Pill>
        ))}
        {f.status !== 'open' && <Pill tone={f.status === 'resolved' ? 'green' : 'slate'}>{f.status}</Pill>}
        <span className="ml-auto text-xs text-slate-400">{formatDateTime(f.createdAt)}</span>
      </div>
      <h3 className="mt-2 font-medium text-slate-900">{f.title}</h3>
      {!compact && <p className="mt-1 text-sm text-slate-600">{f.summary}</p>}
      {!compact && f.suggestedAction && (
        <p className="mt-2 text-sm">
          <span className="font-medium text-slate-700">Suggested: </span>
          <span className="text-slate-600">{f.suggestedAction}</span>
        </p>
      )}
      {!compact && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={() => setOpen((o) => !o)} className="text-xs text-indigo-600 hover:underline">
            {open ? 'Hide evidence' : 'Show the numbers behind this'}
          </button>
          {onStatus && f.status === 'open' && (
            <Button variant="secondary" className="ml-auto !py-1 text-xs" onClick={() => onStatus('acknowledged')}>
              Acknowledge
            </Button>
          )}
          {onStatus && f.status !== 'resolved' && (
            <Button variant="secondary" className={`!py-1 text-xs ${f.status === 'open' ? '' : 'ml-auto'}`} onClick={() => onStatus('resolved')}>
              Mark resolved
            </Button>
          )}
        </div>
      )}
      {open && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
          <code className="block text-xs break-all text-slate-500">{f.evidence.query}</code>
          <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            {f.evidence.numbers.map((n) => (
              <div key={n.label} className="contents">
                <dt className="text-slate-600">{n.label}</dt>
                <dd className="text-right font-medium text-slate-900">{n.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </article>
  )
}
