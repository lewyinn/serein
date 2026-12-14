import { toApiDate } from '@/lib/dates'
import type { Todo, TodoPriority, TodoStatus } from '@/types/productivity'

type Severity = 'secondary' | 'info' | 'success' | 'warn' | 'danger' | 'contrast'

export const TODO_STATUSES: Array<{ value: TodoStatus; label: string }> = [
  { value: 'todo', label: 'Belum' },
  { value: 'in_progress', label: 'Dikerjakan' },
  { value: 'done', label: 'Selesai' },
]

export const TODO_PRIORITIES: Array<{ value: TodoPriority; label: string; severity: Severity }> = [
  { value: 'urgent', label: 'Mendesak', severity: 'danger' },
  { value: 'high', label: 'Tinggi', severity: 'warn' },
  { value: 'medium', label: 'Sedang', severity: 'info' },
  { value: 'low', label: 'Rendah', severity: 'secondary' },
  { value: 'none', label: 'Tanpa prioritas', severity: 'secondary' },
]

export function statusLabel(s: TodoStatus): string {
  return TODO_STATUSES.find((x) => x.value === s)?.label ?? s
}

export function priorityMeta(p: TodoPriority) {
  return TODO_PRIORITIES.find((x) => x.value === p) ?? TODO_PRIORITIES[4]!
}

const PRIORITY_RANK: Record<TodoPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 }

export function byDueThenPriority(a: Todo, b: Todo): number {
  const da = a.due_date ?? '9999-12-31'
  const db = b.due_date ?? '9999-12-31'
  if (da !== db) return da.localeCompare(db)
  if ((a.due_time ?? '') !== (b.due_time ?? '')) return (a.due_time ?? '99').localeCompare(b.due_time ?? '99')
  return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
}

export type TodoGroupKey = 'overdue' | 'today' | 'upcoming' | 'someday' | 'done'

export const TODO_GROUP_LABELS: Record<TodoGroupKey, string> = {
  overdue: 'Terlambat',
  today: 'Hari ini',
  upcoming: 'Mendatang',
  someday: 'Tanpa tanggal',
  done: 'Selesai',
}

export function groupTodos(todos: Todo[], now: Date = new Date()): Array<{ key: TodoGroupKey; items: Todo[] }> {
  const today = toApiDate(now)
  const groups: Record<TodoGroupKey, Todo[]> = { overdue: [], today: [], upcoming: [], someday: [], done: [] }
  for (const t of todos) {
    if (t.status === 'done') groups.done.push(t)
    else if (!t.due_date && !t.start_date) groups.someday.push(t)
    else if (t.due_date && t.due_date < today) groups.overdue.push(t)
    else if ((t.start_date && t.start_date <= today) || t.due_date === today) groups.today.push(t)
    else groups.upcoming.push(t)
  }
  groups.done.sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? ''))
  for (const key of ['overdue', 'today', 'upcoming', 'someday'] as const) groups[key].sort(byDueThenPriority)
  return (Object.keys(groups) as TodoGroupKey[]).map((key) => ({ key, items: groups[key] })).filter((g) => g.items.length)
}

export function isOverdue(t: Todo, now: Date = new Date()): boolean {
  return t.status !== 'done' && !!t.due_date && t.due_date < toApiDate(now)
}
