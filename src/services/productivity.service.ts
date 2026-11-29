import { api, unwrap } from '@/services/http'
import type { ApiResponse, DateString } from '@/types/common'
import type {
  CalendarEvent,
  CalendarSource,
  MentionItem,
  Note,
  NoteInput,
  NotePatch,
  NoteSummary,
  Todo,
  TodoFilters,
  TodoInput,
  TodoPatch,
  TodoStatus,
  TodoUpdateResult,
} from '@/types/productivity'

export interface NoteWithEtag {
  note: Note
  etag: string
}

export const noteService = {
  async list(q?: string): Promise<NoteSummary[]> {
    const res = await api.get<ApiResponse<NoteSummary[]>>('v1/notes', { params: q ? { q } : undefined })
    return unwrap(res) ?? []
  },
  async get(id: string): Promise<NoteWithEtag> {
    const res = await api.get<ApiResponse<Note>>(`v1/notes/${id}`)
    return { note: unwrap(res), etag: String(res.headers.etag ?? '') }
  },
  async create(body: NoteInput): Promise<Note> {
    const res = await api.post<ApiResponse<Note>>('v1/notes', body)
    return unwrap(res)
  },
  async update(id: string, body: NotePatch, etag?: string): Promise<NoteWithEtag> {
    const res = await api.patch<ApiResponse<Note>>(`v1/notes/${id}`, body, {
      headers: etag ? { 'If-Match': etag } : undefined,
    })
    return { note: unwrap(res), etag: String(res.headers.etag ?? '') }
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/notes/${id}`)
  },
}

export const todoService = {
  async list(filters?: TodoFilters): Promise<Todo[]> {
    const res = await api.get<ApiResponse<Todo[]>>('v1/todos', { params: filters })
    return unwrap(res) ?? []
  },
  async get(id: string): Promise<Todo> {
    const res = await api.get<ApiResponse<Todo>>(`v1/todos/${id}`)
    return unwrap(res)
  },
  async create(body: TodoInput): Promise<Todo> {
    const res = await api.post<ApiResponse<Todo>>('v1/todos', body)
    return unwrap(res)
  },
  async update(id: string, body: TodoPatch): Promise<TodoUpdateResult> {
    const res = await api.patch<ApiResponse<TodoUpdateResult>>(`v1/todos/${id}`, body)
    return unwrap(res)
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/todos/${id}`)
  },
  async reorder(status: TodoStatus, ids: string[]): Promise<void> {
    await api.post('v1/todos/reorder', { status, ids })
  },
  async tags(): Promise<string[]> {
    const res = await api.get<ApiResponse<string[]>>('v1/todo-tags')
    return unwrap(res) ?? []
  },
}

export const calendarService = {
  async events(from: DateString, to: DateString, sources: CalendarSource[]): Promise<CalendarEvent[]> {
    const res = await api.get<ApiResponse<CalendarEvent[]>>('v1/calendar-events', {
      params: { from, to, sources: sources.join(',') },
    })
    return unwrap(res) ?? []
  },
  async mentions(q: string): Promise<MentionItem[]> {
    const res = await api.get<ApiResponse<MentionItem[]>>('v1/mention-search', { params: { q, limit: 5 } })
    return unwrap(res) ?? []
  },
}
