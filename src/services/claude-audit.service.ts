import type {
  ClaudeAuditBadge,
  ClaudeAuditImport,
  ClaudeAuditOverview,
  ClaudeAuditRules,
  ClaudeConversationDetail,
  ClaudeConversationItem,
  ClaudeConversationListSummary,
  ClaudeConversationQuery,
  ClaudeMember,
  ClaudeMemberPatchInput,
  ClaudeOverviewQuery,
} from '@/types/claude-audit'
import type { ApiResponse, Paginated, PaginatedResponse } from '@/types/common'

import { api, unwrap, unwrapPage } from './http'

export const claudeAuditService = {
  badge: () => api.get<ApiResponse<ClaudeAuditBadge>>('v1/claude-audit/badge').then(unwrap),

  overview: (params?: ClaudeOverviewQuery) =>
    api.get<ApiResponse<ClaudeAuditOverview>>('v1/claude-audit/overview', { params }).then(unwrap),

  listConversations: (
    params?: ClaudeConversationQuery,
  ): Promise<Paginated<ClaudeConversationItem, ClaudeConversationListSummary>> =>
    api
      .get<PaginatedResponse<ClaudeConversationItem, ClaudeConversationListSummary>>('v1/claude-audit/conversations', { params })
      .then(unwrapPage),

  getConversation: (uuid: string) =>
    api.get<ApiResponse<ClaudeConversationDetail>>(`v1/claude-audit/conversations/${encodeURIComponent(uuid)}`).then(unwrap),

  setReviewed: (uuid: string, reviewed: boolean) =>
    api
      .patch<ApiResponse<ClaudeConversationItem>>(`v1/claude-audit/conversations/${encodeURIComponent(uuid)}/review`, { reviewed })
      .then(unwrap),

  importFiles: (files: File[]) => {
    const fd = new FormData()
    for (const file of files) {
      fd.append('files', file)
    }
    return api
      .post<ApiResponse<ClaudeAuditImport>>('v1/claude-audit/imports', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(unwrap)
  },

  loadDemo: () => api.post<ApiResponse<ClaudeAuditImport>>('v1/claude-audit/demo').then(unwrap),

  clearData: () => api.delete('v1/claude-audit/data').then(() => undefined),

  updateMember: (uuid: string, payload: ClaudeMemberPatchInput) =>
    api.patch<ApiResponse<ClaudeMember>>(`v1/claude-audit/members/${encodeURIComponent(uuid)}`, payload).then(unwrap),

  updateRules: (payload: ClaudeAuditRules) =>
    api.put<ApiResponse<ClaudeAuditRules>>('v1/claude-audit/rules', payload).then(unwrap),
}
