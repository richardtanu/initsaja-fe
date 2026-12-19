// Sample data for the mock API. All numbers are made up.
import type { AgentRun, DashboardSummary, DepartmentDetail, Department, Finding, Upload, User } from './types'

export const MOCK_PASSWORD = 'demo1234'

export const mockUser: User = {
  id: 'usr_1',
  name: 'Demo Owner',
  email: 'owner@demo.initsaja.id',
  role: 'owner',
  departments: ['pos', 'operations', 'hr', 'finance', 'marketing'],
  createdAt: '2026-11-01T00:00:00Z',
  tenant: { id: 'ten_1', name: 'Toko Demo', createdAt: '2026-11-01T00:00:00Z' },
}

const today = new Date('2026-12-19T08:00:00+07:00')
const daysAgo = (n: number) => new Date(today.getTime() - n * 86_400_000).toISOString()

function series(base: number, noise: number, trend: number, days = 30) {
  return Array.from({ length: days }, (_, i) => ({
    date: daysAgo(days - 1 - i).slice(0, 10),
    value: Math.round(base + trend * i + Math.sin(i * 1.7) * noise),
  }))
}

export const mockDashboard: DashboardSummary = {
  generatedAt: daysAgo(0),
  aiSummary:
    'Sales were 6% lower than last week, mostly at the Bandung store, while marketing spend rose 18%. ' +
    'Overtime hours in Operations jumped after two staff left, and stock of the three best-selling items will run out in about 4 days at the current rate. ' +
    'Cash is healthy, but two supplier invoices are overdue.',
  openAlerts: 3,
  departments: [
    {
      department: 'pos',
      status: 'attention',
      headline: 'Revenue down 6% week over week',
      lastDataAt: daysAgo(0),
      metrics: [
        { key: 'revenue', label: 'Revenue (7d)', value: 184_500_000, unit: 'IDR', changePct: -6.2 },
        { key: 'transactions', label: 'Transactions', value: 3_912, unit: 'count', changePct: -3.1 },
        { key: 'avg_ticket', label: 'Avg ticket', value: 47_163, unit: 'IDR', changePct: -3.2 },
      ],
    },
    {
      department: 'operations',
      status: 'attention',
      headline: '3 top items run out in ~4 days',
      lastDataAt: daysAgo(1),
      metrics: [
        { key: 'orders', label: 'Orders (7d)', value: 1_204, unit: 'count', changePct: 2.4 },
        { key: 'fulfilment', label: 'Avg fulfilment', value: 26, unit: 'hours', changePct: 14 },
      ],
    },
    {
      department: 'hr',
      status: 'attention',
      headline: 'Overtime up 31% after 2 resignations',
      lastDataAt: daysAgo(3),
      metrics: [
        { key: 'headcount', label: 'Headcount', value: 42, unit: 'count', changePct: -4.5 },
        { key: 'overtime', label: 'Overtime hours', value: 318, unit: 'hours', changePct: 31 },
      ],
    },
    {
      department: 'finance',
      status: 'ok',
      headline: 'Cash covers 3.4 months of costs',
      lastDataAt: daysAgo(5),
      metrics: [
        { key: 'cash', label: 'Cash', value: 912_000_000, unit: 'IDR', changePct: 1.8 },
        { key: 'ap_overdue', label: 'Overdue payables', value: 2, unit: 'count' },
      ],
    },
    {
      department: 'marketing',
      status: 'no_data',
      headline: 'No screenshots uploaded this week',
      lastDataAt: daysAgo(9),
      metrics: [
        { key: 'spend', label: 'Ad spend (last)', value: 14_200_000, unit: 'IDR', changePct: 18 },
        { key: 'cpa', label: 'Cost per conversion', value: 61_000, unit: 'IDR', changePct: 22 },
      ],
    },
  ],
}

export const mockDepartmentDetail = (d: Department): DepartmentDetail => {
  const summary = mockDashboard.departments.find((x) => x.department === d)!
  const s = {
    pos: { key: 'revenue', label: 'Daily revenue', unit: 'IDR' as const, points: series(27_000_000, 2_500_000, -80_000) },
    operations: { key: 'orders', label: 'Daily orders', unit: 'count' as const, points: series(170, 18, 0.4) },
    hr: { key: 'overtime', label: 'Daily overtime hours', unit: 'hours' as const, points: series(32, 6, 0.6) },
    finance: { key: 'cash', label: 'Cash balance', unit: 'IDR' as const, points: series(880_000_000, 9_000_000, 1_000_000) },
    marketing: { key: 'spend', label: 'Daily ad spend', unit: 'IDR' as const, points: series(1_800_000, 300_000, 15_000) },
  }[d]
  return { department: d, metrics: summary.metrics, series: s }
}

export const mockFindings: Finding[] = [
  {
    id: 'fnd_1',
    runId: 'run_1',
    departments: ['pos', 'marketing'],
    severity: 'critical',
    title: 'Bandung store sales fell 14% while ad spend rose',
    summary:
      'Bandung revenue dropped from Rp 61.2M to Rp 52.6M week over week. Over the same week, Instagram spend for Bandung rose 18% with fewer conversions.',
    evidence: {
      query: "compare_periods(metric='revenue', dimension='store', period='7d')",
      numbers: [
        { label: 'Bandung revenue, this week', value: 'Rp 52.6M' },
        { label: 'Bandung revenue, last week', value: 'Rp 61.2M' },
        { label: 'Instagram spend change', value: '+18%' },
      ],
    },
    suggestedAction: 'Pause the Bandung Instagram campaign and check whether the promo price was applied at the till.',
    status: 'open',
    createdAt: daysAgo(0),
    updatedAt: daysAgo(0),
  },
  {
    id: 'fnd_2',
    runId: 'run_1',
    departments: ['operations', 'pos'],
    severity: 'warning',
    title: 'Three best-selling items run out in about 4 days',
    summary: 'At the last 7 days’ sales rate, stock of Kopi Susu 1L, Roti Coklat and Teh Melati covers 3 to 5 days.',
    evidence: {
      query: "run_sql('select item, stock, avg_daily_sold from stock_cover where cover_days < 7')",
      numbers: [
        { label: 'Kopi Susu 1L', value: '3.2 days' },
        { label: 'Roti Coklat', value: '4.1 days' },
        { label: 'Teh Melati', value: '4.8 days' },
      ],
    },
    suggestedAction: 'Reorder these three items today.',
    status: 'open',
    createdAt: daysAgo(0),
    updatedAt: daysAgo(0),
  },
  {
    id: 'fnd_3',
    runId: 'run_2',
    departments: ['hr', 'operations'],
    severity: 'warning',
    title: 'Overtime up 31% and fulfilment slower after two resignations',
    summary: 'Overtime rose from 243 to 318 hours. Average fulfilment time went from 23 to 26 hours over the same period.',
    evidence: {
      query: "compare_periods(metric='overtime_hours', period='30d')",
      numbers: [
        { label: 'Overtime, this month', value: '318 h' },
        { label: 'Overtime, last month', value: '243 h' },
      ],
    },
    suggestedAction: 'Start hiring for the two open warehouse roles.',
    status: 'open',
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
  },
  {
    id: 'fnd_4',
    runId: 'run_2',
    departments: ['finance'],
    severity: 'info',
    title: 'Two supplier invoices are past due',
    summary: 'Invoices from CV Sumber Rejeki (Rp 18.4M) and PT Maju Jaya (Rp 7.9M) are 6 and 11 days late.',
    evidence: {
      query: "query_metrics(metric='ap_overdue', dimension='supplier')",
      numbers: [
        { label: 'CV Sumber Rejeki', value: 'Rp 18.4M, 6 days' },
        { label: 'PT Maju Jaya', value: 'Rp 7.9M, 11 days' },
      ],
    },
    status: 'acknowledged',
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
  },
]

export const mockRuns: AgentRun[] = [
  {
    id: 'run_1',
    requestedBy: null,
    trigger: 'scheduled',
    datasetIds: [],
    model: 'claude-opus-5-5',
    inputTokens: 18_420,
    outputTokens: 1_310,
    createdAt: daysAgo(0),
    status: 'succeeded',
    title: 'Daily report',
    startedAt: daysAgo(0),
    finishedAt: daysAgo(0),
    findingIds: ['fnd_1', 'fnd_2'],
    report: `## Daily report

**Overall:** revenue was **Rp 184.5M** over the last 7 days, 6.2% below the week before.

### What changed
- **Bandung store** drove most of the drop (−14%). Instagram spend for Bandung rose 18% in the same week.
- **Stock:** three best-sellers will run out within about 4 days.

### Suggested next steps
1. Pause the Bandung Instagram campaign and check promo pricing at the till.
2. Reorder Kopi Susu 1L, Roti Coklat and Teh Melati today.`,
  },
  {
    id: 'run_2',
    requestedBy: null,
    trigger: 'new_data',
    datasetIds: ['ds_1'],
    model: 'claude-opus-5-5',
    inputTokens: 9_870,
    outputTokens: 820,
    createdAt: daysAgo(1),
    status: 'succeeded',
    title: 'Check after HR sheet upload',
    startedAt: daysAgo(1),
    finishedAt: daysAgo(1),
    findingIds: ['fnd_3', 'fnd_4'],
    report: `## New HR data check

Overtime hours rose **31%** month over month after two resignations in the warehouse team. Fulfilment time rose from 23 to 26 hours.

Finance: two supplier invoices are overdue (Rp 26.3M in total).`,
  },
]

export const mockUploads: Upload[] = [
  {
    id: 'upl_1',
    department: 'hr',
    filename: 'absensi-desember.xlsx',
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    size: 84_211,
    status: 'parsed',
    userId: 'usr_1',
    datasetIds: ['ds_1'],
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
  },
  {
    id: 'upl_2',
    department: 'marketing',
    filename: 'ig-insights-week49.png',
    contentType: 'image/png',
    size: 412_009,
    status: 'needs_review',
    error: 'Automatic screenshot extraction is not built yet.',
    userId: 'usr_1',
    datasetIds: [],
    createdAt: daysAgo(9),
    updatedAt: daysAgo(9),
  },
]
