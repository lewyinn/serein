import type { EventInput } from '@fullcalendar/core'

import { formatRupiah, formatSigned } from '@/lib/money'
import type { Permission } from '@/types/auth'
import type { CalendarEvent, CalendarSource } from '@/types/productivity'

export const CALENDAR_SOURCES: Array<{ value: CalendarSource; label: string; permission?: Permission }> = [
  { value: 'todo', label: 'To-do' },
  { value: 'transaction', label: 'Transaksi', permission: 'finance.read' },
  { value: 'schedule', label: 'Jadwal', permission: 'finance.read' },
  { value: 'subscription', label: 'Langganan', permission: 'finance.read' },
  { value: 'invoice', label: 'Invoice', permission: 'invoice.read' },
]

export const SOURCE_LABELS = Object.fromEntries(CALENDAR_SOURCES.map((s) => [s.value, s.label])) as Record<CalendarSource, string>

const DONE_STATUSES = new Set(['done', 'completed', 'paid', 'skipped'])

export function isEventDone(e: CalendarEvent): boolean {
  return DONE_STATUSES.has(e.status)
}

export function eventAmountText(e: CalendarEvent): string | null {
  if (e.amount === null) return null
  return e.kind ? formatSigned(e.amount, e.kind) : formatRupiah(e.amount)
}

/** Urutan dalam satu hari: item sepanjang hari dulu, lalu menurut jam, lalu judul. */
export function compareEvents(a: CalendarEvent, b: CalendarEvent): number {
  if (!a.time !== !b.time) return a.time ? 1 : -1
  if (a.time && b.time && a.time !== b.time) return a.time < b.time ? -1 : 1
  return a.title.localeCompare(b.title, 'id')
}

/** Memetakan event API ke format FullCalendar; warna diatur lewat kelas `ev-*` di style.css. */
export function toFullCalendarEvent(e: CalendarEvent): EventInput {
  const money = eventAmountText(e)
  const title = money ? `${e.title} · ${money}` : e.title
  return {
    id: e.id,
    title,
    start: e.time ? `${e.date}T${e.time}` : e.date,
    allDay: !e.time,
    editable: e.editable,
    classNames: [`ev-${e.source}`, isEventDone(e) ? 'ev-done' : ''].filter(Boolean),
    extendedProps: { source: e.source, refId: e.ref_id, raw: e },
  }
}
