// Tipe fitur produktivitas (Notes, To-do, Kalender), mengikuti backend/model/dto/{note,todo,calendar}_dto.go.

import type { DateString, Money, Timestamp } from './common'

/** Dokumen blok TipTap (JSON). */
export interface RichDoc {
  type: 'doc'
  content?: unknown[]
}

export interface NoteSummary {
  id: string
  parent_id: string | null
  title: string
  icon: string
  position: number
  is_favorite: boolean
  updated_at: Timestamp
  snippet?: string
}

export interface Note extends Omit<NoteSummary, 'snippet'> {
  content: RichDoc
  created_at: Timestamp
}

export interface NoteInput {
  title?: string
  icon?: string
  parent_id?: string | null
  content?: RichDoc
}

export interface NotePatch {
  title?: string
  icon?: string
  content?: RichDoc
  is_favorite?: boolean
  parent_id?: string
  clear_parent?: boolean
  position?: number
}

export type TodoStatus = 'todo' | 'in_progress' | 'done'
export type TodoPriority = 'none' | 'low' | 'medium' | 'high' | 'urgent'

export interface Todo {
  id: string
  title: string
  status: TodoStatus
  priority: TodoPriority
  start_date: DateString | null
  due_date: DateString | null
  due_time: string | null
  tags: string[]
  content: RichDoc
  position: number
  rrule: string | null
  rule_text: string
  note_id: string | null
  completed_at: Timestamp | null
  created_at: Timestamp
  updated_at: Timestamp
}

export interface TodoUpdateResult extends Todo {
  next?: Todo
}

export interface TodoInput {
  title: string
  status?: TodoStatus
  priority?: TodoPriority
  start_date?: DateString | null
  due_date?: DateString | null
  due_time?: string | null
  tags?: string[]
  content?: RichDoc
  rrule?: string | null
  note_id?: string | null
}

export interface TodoPatch {
  title?: string
  status?: TodoStatus
  priority?: TodoPriority
  start_date?: DateString
  clear_start_date?: boolean
  due_date?: DateString
  clear_due_date?: boolean
  due_time?: string
  clear_due_time?: boolean
  tags?: string[]
  content?: RichDoc
  rrule?: string
  clear_rrule?: boolean
}

export interface TodoFilters {
  status?: TodoStatus
  priority?: TodoPriority
  tag?: string
  q?: string
  due_from?: DateString
  due_to?: DateString
  include_done?: boolean
}

export type CalendarSource = 'todo' | 'transaction' | 'schedule' | 'subscription' | 'invoice'

export interface CalendarEvent {
  id: string
  source: CalendarSource
  ref_id: string
  title: string
  date: DateString
  time: string | null
  amount: Money | null
  kind: 'income' | 'expense' | 'transfer' | null
  status: string
  editable: boolean
}

export type MentionType = 'note' | 'todo' | 'project' | 'invoice'

export interface MentionItem {
  type: MentionType
  id: string
  label: string
  hint: string
}
