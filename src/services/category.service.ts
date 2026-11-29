import { api, unwrap } from '@/services/http'
import type {
  Category,
  CategoryBudgetFilters,
  CategoryBudgetSummary,
  CategoryFilters,
  CategoryInput,
  CategoryPatch,
} from '@/types/category'
import type { ApiResponse } from '@/types/common'

export const categoryService = {
  async list(filters?: CategoryFilters): Promise<Category[]> {
    const res = await api.get<ApiResponse<Category[]>>('v1/categories', { params: filters })
    return unwrap(res) ?? []
  },
  async budgetSummary(filters?: CategoryBudgetFilters): Promise<CategoryBudgetSummary> {
    const res = await api.get<ApiResponse<CategoryBudgetSummary>>('v1/categories/budgets', { params: filters })
    return unwrap(res)
  },
  async create(body: CategoryInput): Promise<Category> {
    const res = await api.post<ApiResponse<Category>>('v1/categories', body)
    return unwrap(res)
  },
  async update(id: string, body: CategoryPatch): Promise<Category> {
    const res = await api.patch<ApiResponse<Category>>(`v1/categories/${id}`, body)
    return unwrap(res)
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/categories/${id}`)
  },
}
