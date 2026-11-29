export type Money = number

export type DecimalString = string

export type DateString = string

export type Timestamp = string

export type Scope = 'personal' | 'business'

export interface Pagination {
  page: number
  limit: number
  total_rows: number
  total_pages: number
}

export interface Paginated<T, S = undefined> {
  data: T[]
  pagination: Pagination
  summary?: S
}

export interface PageQuery {
  page?: number
  limit?: number
}

export interface ApiFieldError {
  field: string
  message: string
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
}

export interface PaginatedResponse<T, S = undefined> {
  success: boolean
  message: string
  data: T[]
  pagination: Pagination
  summary?: S
}

export class ApiError extends Error {
  status: number
  fieldErrors: ApiFieldError[]
  retryAfter?: number
  /** Kode galat dari `error.code` bila server mengirimnya. */
  code?: string
  /** Isi `error` bila berupa objek (bukan daftar galat field). */
  details?: Record<string, unknown>

  constructor(
    status: number,
    message: string,
    fieldErrors: ApiFieldError[] = [],
    retryAfter?: number,
    extra?: { code?: string; details?: Record<string, unknown> },
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
    this.retryAfter = retryAfter
    this.code = extra?.code
    this.details = extra?.details
  }
}
