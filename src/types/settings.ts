import type { Money } from './common'

export interface GeneralSettings {
  timezone: string
  date_format: string
  currency: string
}

/** unified: semua akun dipakai bersama. separated: akun dipisah per workspace. */
export type AccountAllocationMode = 'unified' | 'separated'

export interface FinanceSettings {
  safe_threshold: Money
  overdue_assumption_days: number
  account_allocation_mode?: AccountAllocationMode
}

export interface InvoiceSettings {
  number_format: string
  default_due_days: number
  default_notes: string
  default_terms: string
  income_category_id?: string | null
}

export interface Settings {
  general: GeneralSettings
  finance: FinanceSettings
  invoice: InvoiceSettings
}

export interface SettingsPatch {
  general?: Partial<GeneralSettings>
  finance?: Partial<FinanceSettings>
  invoice?: Partial<Omit<InvoiceSettings, 'income_category_id'>> & {
    income_category_id?: string | null
  }
}
