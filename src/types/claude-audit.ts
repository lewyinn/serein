import type { Money, PageQuery, Timestamp } from './common'

export type ClaudeRiskLevel = 'SAFE' | 'WARNING' | 'DANGER'

export type ClaudeFindingCategory =
  | 'AI_REFUSAL'
  | 'JAILBREAK'
  | 'MALWARE_EXPLOIT'
  | 'NSFW_SEVERE'
  | 'SECRET_LEAK'
  | 'CUSTOM_KEYWORD'
  | 'CONCURRENT_SESSION'
  | 'NONSTOP_ACTIVITY'
  | 'BURST_RATE'
  | 'PROJECT_RISK'

export type ClaudeSeatStatus = 'active_paid' | 'overdue_active' | 'inactive_sub' | 'unlinked'

export interface ClaudeRelatedTurn {
  conv_uuid: string
  conv_name: string
  msg_uuid: string
  sender: 'human' | 'assistant'
  text: string
  created_at: Timestamp
  is_current_conv: boolean
}

export interface ClaudeFinding {
  id: string
  level: ClaudeRiskLevel
  category: ClaudeFindingCategory
  title: string
  description: string
  matched_pattern?: string
  conversation_uuid: string
  conversation_name: string
  message_uuid?: string
  timestamp?: Timestamp
  current_message_preview?: string
  related_conversation_uuid?: string
  related_conversation_name?: string
  related_message_preview?: string
  related_turns?: ClaudeRelatedTurn[]
  evidence_text?: string
  evidence_masked_text?: string
}

export interface ClaudeToolCall {
  name: string
  detail?: string
  full_input?: string
  result_text?: string
}

export interface ClaudeMessage {
  uuid: string
  sender: 'human' | 'assistant'
  text: string
  thinking_summaries: string[]
  tool_calls: ClaudeToolCall[]
  attachments: string[]
  created_at: Timestamp
  findings: ClaudeFinding[]
}

export interface ClaudeConversationItem {
  conv_uuid: string
  business_id: string | null
  owner_uuid: string
  owner_name: string
  owner_email: string
  name: string
  model: string
  first_human_preview: string
  created_at: Timestamp
  updated_at: Timestamp
  message_count: number
  human_prompt_count: number
  estimated_tokens: number
  tool_call_count: number
  risk_level: ClaudeRiskLevel
  reviewed: boolean
  reviewed_at: Timestamp | null
  is_new_in_latest: boolean
  has_new_activity_in_latest: boolean
  findings: ClaudeFinding[]
}

export interface ClaudeConversationDetail extends ClaudeConversationItem {
  messages: ClaudeMessage[]
}

export interface ClaudeMember {
  account_uuid: string
  business_id: string | null
  full_name: string
  email: string
  custom_name: string
  custom_email: string
  display_name: string
  display_email: string
  active_in_org: boolean
  notes: string
  conversations_count: number
  total_prompts: number
  estimated_tokens: number
  tool_call_count: number
  quota_share_pct: number
  is_heavy_abuser: boolean
  danger_count: number
  warning_count: number
  safe_count: number
  unreviewed_risk_count: number
  active_hours_count: number
  hourly_prompts: number[]
  last_active_at: Timestamp | null
  subscription_id: string | null
  auto_matched_sub: boolean
  subscription_name?: string
  subscription_client?: string
  subscription_amount: Money
  unpaid_count: number
  unpaid_amount: Money
  paid_total: Money
  next_due_on: string | null
  seat_status: ClaudeSeatStatus
}

export interface ClaudeProject {
  project_uuid: string
  name: string
  description: string
  is_private: boolean
  prompt_template: string
  owner_uuid: string
  owner_name: string
  risk_level: ClaudeRiskLevel
  findings: ClaudeFinding[]
  created_at: Timestamp
  updated_at: Timestamp
}

export interface ClaudeArtifact {
  artifact_id: string
  title: string
  kind: string
  owner_uuid: string
  owner_name: string
  versions_count: number
  visibility: string
  created_at: Timestamp
  updated_at: Timestamp
}

export interface ClaudeAuditImport {
  id: string
  business_id: string | null
  source_label: string
  members_count: number
  conversations_count: number
  projects_count: number
  artifacts_count: number
  new_conversations_count: number
  updated_conversations_count: number
  new_danger_count: number
  new_warning_count: number
  ban_shield_score: number
  created_at: Timestamp
}

export interface ClaudeAuditRules {
  overlap_window_minutes: number
  nonstop_hours_threshold: number
  burst_prompts_per_minute: number
  enable_coding_fp_guard: boolean
  enable_secret_scanner: boolean
  heavy_quota_share_pct: number
  heavy_min_tokens: number
  custom_danger_keywords: string[]
}

export interface ClaudeHourBucket {
  hour: number
  normal: number
  warning: number
  danger: number
  total: number
}

export interface ClaudeSeatBillingSummary {
  active_members_count: number
  linked_count: number
  unlinked_count: number
  overdue_active_count: number
  inactive_sub_count: number
  monthly_seat_revenue: Money
  unpaid_seat_total: Money
  collected_seat_total: Money
}

export interface ClaudeAuditBadge {
  unreviewed_danger_count: number
  unreviewed_warning_count: number
  overdue_seat_count: number
  action_required_count: number
  ban_shield_score: number
}

export interface ClaudeAuditOverview {
  has_data: boolean
  total_conversations: number
  danger_count: number
  warning_count: number
  safe_count: number
  unreviewed_danger_count: number
  unreviewed_warning_count: number
  delta_new_conversations: number
  delta_updated_convs: number
  total_prompts: number
  total_estimated_tokens: number
  active_hours_spread: number
  ban_shield_score: number
  ban_shield_status: string
  hourly_histogram: ClaudeHourBucket[]
  seat_billing: ClaudeSeatBillingSummary
  priority_alerts: ClaudeConversationItem[]
  members: ClaudeMember[]
  projects: ClaudeProject[]
  artifacts: ClaudeArtifact[]
  latest_import: ClaudeAuditImport | null
  recent_imports: ClaudeAuditImport[]
  rules: ClaudeAuditRules
}

export interface ClaudeOverviewQuery {
  from?: string
  to?: string
}

export interface ClaudeConversationListSummary {
  total_count: number
  danger_count: number
  warning_count: number
  safe_count: number
  unreviewed_count: number
}

export interface ClaudeConversationQuery extends PageQuery {
  member_uuid?: string
  risk_level?: 'ALL' | ClaudeRiskLevel
  category?: 'ALL' | ClaudeFindingCategory
  reviewed?: 'all' | 'unreviewed' | 'reviewed'
  delta_only?: boolean
  q?: string
  from?: string
  to?: string
}

export interface ClaudeMemberPatchInput {
  custom_name?: string
  custom_email?: string
  subscription_id?: string | null
  clear_sub_link?: boolean
  notes?: string
}
