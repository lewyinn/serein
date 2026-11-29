import type { Account } from './account'
import type { DateString, Money } from './common'
import type { Transaction, TransactionKind } from './transaction'

export type DashboardScope = 'overview' | 'personal' | 'business'

export interface DashboardSummary {
  income: Money
  expense: Money
  net: Money
  prev_income: Money
  prev_expense: Money
  prev_net: Money
  income_delta_pct: number | null
  expense_delta_pct: number | null
  net_delta_pct: number | null
}

export interface SparklinePoint {
  date: DateString
  income: Money
  expense: Money
  net: Money
}

export interface MonthlyTrendPoint {
  month: string
  income: Money
  expense: Money
}

export interface CategoryExpenseItem {
  category_id: string | null
  name: string
  color: string
  amount: Money
  pct: number
}

export interface UpcomingScheduleItem {
  schedule_id: string
  name: string
  kind: TransactionKind
  scope?: 'personal' | 'business' | null
  amount: Money
  date: DateString
  account_name: string
}

export interface ReceivablesSummary {
  count: number
  total: Money
  overdue_count: number
  overdue_total: Money
}

export interface DashboardBusinessExtras {
  receivables: ReceivablesSummary
  revenue_by_business_name: Array<{ business_id: string | null; business_name: string; amount: Money }>
  revenue_by_project: Array<{ project_id: string | null; project_name: string; amount: Money }>
}

export interface Dashboard {
  scope: DashboardScope
  from: DateString
  to: DateString
  summary: DashboardSummary
  sparklines: SparklinePoint[]
  balances?: Account[]
  total_balance?: Money
  avg_daily_expense?: Money
  monthly_trend: MonthlyTrendPoint[]
  expense_by_category: CategoryExpenseItem[]
  recent_transactions: Transaction[]
  upcoming: UpcomingScheduleItem[]
  pending_count: number
  business_extras?: DashboardBusinessExtras
}

export interface DashboardFilters {
  from?: DateString
  to?: DateString
}

export interface CashflowItem {
  date: DateString
  amount: Money
  source: string
  ref_id: string
  label: string
  scope?: string
}

export interface CashflowDay {
  date: DateString
  inflow: Money
  outflow: Money
  balance: Money
  items: CashflowItem[]
}

export interface CashflowBreach {
  date: DateString
  balance: Money
  shortfall: Money
}

export type CashflowHorizon = 30 | 60 | 90

export interface CashflowProjection {
  scope: DashboardScope
  horizon_days: number
  start_balance: Money
  safe_threshold: Money
  days: CashflowDay[]
  breaches: CashflowBreach[]
}

export type PeriodKey = 'this_month' | 'last_month' | 'last_3_months' | 'this_year' | 'custom'
