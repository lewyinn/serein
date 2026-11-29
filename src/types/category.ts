import type { DateString, Money, Timestamp } from './common'
import type { DashboardScope } from './dashboard'

export type CategoryKind = 'income' | 'expense'
export type CategoryScope = 'personal' | 'business' | 'both'
export type BudgetStatus = 'safe' | 'warning' | 'exceeded'

export interface Category {
  id: string
  name: string
  kind: CategoryKind
  scope: CategoryScope
  parent_id?: string | null
  icon: string
  color: string
  monthly_budget?: Money | null
  archived_at?: Timestamp | null
  created_at: Timestamp
  updated_at: Timestamp
}

export interface CategoryInput {
  name: string
  kind: CategoryKind
  scope: CategoryScope
  parent_id?: string
  icon?: string
  color?: string
  monthly_budget?: Money | null
}

export interface CategoryPatch {
  name?: string
  scope?: CategoryScope
  parent_id?: string
  clear_parent?: boolean
  icon?: string
  color?: string
  monthly_budget?: Money | null
  clear_budget?: boolean
  archived?: boolean
}

export interface CategoryFilters {
  kind?: CategoryKind
  scope?: CategoryScope
  archived?: boolean
}

export interface CategoryBudgetFilters {
  month?: string
  scope?: DashboardScope
}

export interface CategoryBudgetItem {
  category_id: string
  parent_id?: string | null
  name: string
  scope: CategoryScope
  icon: string
  color: string
  monthly_budget: Money
  spent: Money
  remaining: Money
  usage_pct: number
  status: BudgetStatus
}

export interface CategoryBudgetSummary {
  month: string
  from: DateString
  to: DateString
  scope: DashboardScope
  total_budget: Money
  total_spent: Money
  warning_count: number
  exceeded_count: number
  items: CategoryBudgetItem[]
}

export interface CategoryForm {
  name: string
  scope: CategoryScope
  parentId: string | null
  icon: string
  color: string
  monthlyBudget: number | null
}
