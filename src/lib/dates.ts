import {
  differenceInCalendarDays,
  endOfMonth,
  endOfYear,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfYear,
  subMonths,
} from 'date-fns'
import { id } from 'date-fns/locale'

import type { DateString, Timestamp } from '@/types/common'

export let DATE_FORMAT = 'd MMM yyyy'

export const DATE_FORMAT_OPTIONS: Array<{ value: string; pattern: string }> = [
  { value: 'DD MMM YYYY', pattern: 'd MMM yyyy' },
  { value: 'DD/MM/YYYY', pattern: 'dd/MM/yyyy' },
  { value: 'YYYY-MM-DD', pattern: 'yyyy-MM-dd' },
]

export function setDisplayDateFormat(setting: string | null | undefined): void {
  DATE_FORMAT = DATE_FORMAT_OPTIONS.find((o) => o.value === setting)?.pattern ?? 'd MMM yyyy'
}

export function parseApiDate(value: DateString | null | undefined): Date | null {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return isValid(date) ? date : null
}

export function toApiDate(date: Date): DateString {
  return format(date, 'yyyy-MM-dd')
}

function toDate(value: Date | DateString | Timestamp | null | undefined): Date | null {
  if (!value) return null
  if (value instanceof Date) return isValid(value) ? value : null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return parseApiDate(value)
  const parsed = parseISO(value)
  return isValid(parsed) ? parsed : null
}

export function formatDate(value: Date | DateString | Timestamp | null | undefined, pattern = DATE_FORMAT): string {
  const date = toDate(value)
  return date ? format(date, pattern, { locale: id }) : '—'
}

export function formatDateTime(value: Date | Timestamp | null | undefined): string {
  const date = toDate(value)
  return date ? format(date, `${DATE_FORMAT}, HH:mm`, { locale: id }) : '—'
}

export function formatDayHeader(value: Date | DateString | null | undefined): string {
  const date = toDate(value)
  return date ? format(date, 'EEEE, d MMM', { locale: id }) : '—'
}

export function formatRelativeDay(value: Date | DateString | null | undefined, now: Date = new Date()): string {
  const date = toDate(value)
  if (!date) return '—'
  const diff = differenceInCalendarDays(date, now)
  if (diff === 0) return 'Hari ini'
  if (diff === 1) return 'Besok'
  if (diff === -1) return 'Kemarin'
  return diff > 0 ? `${diff} hari lagi` : `${Math.abs(diff)} hari lalu`
}

export function greeting(date: Date = new Date()): string {
  const h = date.getHours()
  if (h >= 4 && h <= 10) return 'Selamat pagi'
  if (h >= 11 && h <= 14) return 'Selamat siang'
  if (h >= 15 && h <= 17) return 'Selamat sore'
  return 'Selamat malam'
}

export type PeriodPreset = 'this_month' | 'last_month' | 'last_3_months' | 'this_year'

export function periodRange(preset: PeriodPreset, now: Date = new Date()): { from: DateString; to: DateString } {
  switch (preset) {
    case 'last_month': {
      const prev = subMonths(now, 1)
      return { from: toApiDate(startOfMonth(prev)), to: toApiDate(endOfMonth(prev)) }
    }
    case 'last_3_months':
      return { from: toApiDate(startOfMonth(subMonths(now, 2))), to: toApiDate(endOfMonth(now)) }
    case 'this_year':
      return { from: toApiDate(startOfYear(now)), to: toApiDate(endOfYear(now)) }
    default:
      return { from: toApiDate(startOfMonth(now)), to: toApiDate(endOfMonth(now)) }
  }
}

export function formatMonthShort(month: string): string {
  const date = parseApiDate(`${month}-01`)
  return date ? format(date, 'MMM yy', { locale: id }) : month
}

export function formatRelativeTime(value: Date | Timestamp | null | undefined, now: Date = new Date()): string {
  const date = toDate(value)
  if (!date) return '—'
  const diff = differenceInCalendarDays(date, now)
  const time = format(date, 'HH:mm')
  if (diff === 0) return date.getTime() <= now.getTime() ? `${time} tadi` : time
  if (diff === -1) return `kemarin ${time}`
  return formatDateTime(date)
}
