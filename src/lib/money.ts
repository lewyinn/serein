import type { Money } from '@/types/common'

export const MINUS = '−'

const grouping = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0, useGrouping: true })

function groupDigits(value: number): string {
  return grouping.format(Math.abs(Math.trunc(value)))
}

export function formatRupiah(value: Money | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  const sign = value < 0 ? MINUS : ''
  return `${sign}Rp ${groupDigits(value)}`
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return `${value < 0 ? MINUS : ''}${groupDigits(value)}`
}

const COMPACT_UNITS: Array<{ size: number; suffix: string }> = [
  { size: 1_000_000_000_000, suffix: 'T' },
  { size: 1_000_000_000, suffix: 'M' },
  { size: 1_000_000, suffix: 'jt' },
  { size: 1_000, suffix: 'rb' },
]

export function formatCompact(value: Money | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  const abs = Math.abs(Math.trunc(value))
  const sign = value < 0 ? MINUS : ''
  const unit = COMPACT_UNITS.find((u) => abs >= u.size)
  if (!unit) return `${sign}Rp ${groupDigits(abs)}`
  const tenths = Math.floor((abs * 10) / unit.size)
  const whole = Math.floor(tenths / 10)
  const decimal = tenths % 10
  const number = decimal === 0 ? groupDigits(whole) : `${groupDigits(whole)},${decimal}`
  return `${sign}Rp ${number} ${unit.suffix}`
}

export type MoneyKind = 'income' | 'expense' | 'transfer'

export function formatSigned(value: Money, kind: MoneyKind): string {
  const abs = `Rp ${groupDigits(value)}`
  if (kind === 'income') return `+${abs}`
  if (kind === 'expense') return `${MINUS}${abs}`
  return abs
}

export function parseRupiah(input: string | null | undefined): Money | null {
  if (!input) return null
  const trimmed = input.trim()
  const negative = /^[-−]/.test(trimmed)
  const digits = trimmed.replace(/[^\d]/g, '')
  if (!digits) return null
  const value = Number(digits)
  if (!Number.isSafeInteger(value)) return null
  return negative ? -value : value
}

export function formatPercent(value: number | string | null | undefined, maxDecimals = 1): string {
  if (value === null || value === undefined || value === '') return '—'
  const num = typeof value === 'string' ? Number(value) : value
  if (Number.isNaN(num)) return '—'
  return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: maxDecimals }).format(num)}%`
}
