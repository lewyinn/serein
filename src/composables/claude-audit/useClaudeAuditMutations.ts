import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { claudeAuditService } from '@/services/claude-audit.service'
import type { ClaudeAuditRules, ClaudeMemberPatchInput } from '@/types/claude-audit'

import { claudeAuditKeys } from './useClaudeAuditQueries'

export function useImportClaudeAuditMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (files: File[]) => claudeAuditService.importFiles(files),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: claudeAuditKeys.all })
    },
  })
}

export function useLoadClaudeDemoMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => claudeAuditService.loadDemo(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: claudeAuditKeys.all })
    },
  })
}

export function useClearClaudeAuditMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => claudeAuditService.clearData(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: claudeAuditKeys.all })
    },
  })
}

export function useSetClaudeReviewedMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ uuid, reviewed }: { uuid: string; reviewed: boolean }) => claudeAuditService.setReviewed(uuid, reviewed),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: claudeAuditKeys.all })
      void qc.invalidateQueries({ queryKey: claudeAuditKeys.detail(vars.uuid) })
    },
  })
}

export function useUpdateClaudeMemberMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ uuid, payload }: { uuid: string; payload: ClaudeMemberPatchInput }) =>
      claudeAuditService.updateMember(uuid, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: claudeAuditKeys.all })
    },
  })
}

export function useUpdateClaudeRulesMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: ClaudeAuditRules) => claudeAuditService.updateRules(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: claudeAuditKeys.all })
    },
  })
}
