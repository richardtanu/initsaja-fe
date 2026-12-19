import type { Metric } from '../api/types'

const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
const num = new Intl.NumberFormat('id-ID')

export function formatValue(value: number, unit?: Metric['unit'] | string): string {
  switch (unit) {
    case 'IDR':
      if (Math.abs(value) >= 1_000_000) return `Rp ${(value / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
      return idr.format(value)
    case '%':
      return `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
    case 'hours':
      return `${num.format(value)} h`
    default:
      return num.format(value)
  }
}

export function formatChange(pct?: number): string {
  if (pct === undefined) return ''
  const sign = pct > 0 ? '+' : ''
  return `${sign}${pct.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}
