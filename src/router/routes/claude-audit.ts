import type { RouteRecordRaw } from 'vue-router'

export const claudeAuditRoutes: RouteRecordRaw[] = [
  {
    path: '/dashboard/claude-audit',
    name: 'claude-audit-overview',
    component: () => import('@/views/Dashboard/ClaudeAudit/ClaudeAuditOverviewView.vue'),
    meta: { layout: 'app', permission: 'audit.read', developerOnly: true, title: 'Audit AI · Ringkasan' },
  },
  {
    path: '/dashboard/claude-audit/conversations',
    name: 'claude-audit-conversations',
    component: () => import('@/views/Dashboard/ClaudeAudit/ClaudeAuditConversationsView.vue'),
    meta: { layout: 'app', permission: 'audit.read', developerOnly: true, title: 'Audit AI · Log Percakapan' },
  },
  {
    path: '/dashboard/claude-audit/members',
    name: 'claude-audit-members',
    component: () => import('@/views/Dashboard/ClaudeAudit/ClaudeAuditMembersView.vue'),
    meta: { layout: 'app', permission: 'audit.read', developerOnly: true, title: 'Audit AI · Member & Seat' },
  },
  {
    path: '/dashboard/claude-audit/workspaces',
    name: 'claude-audit-workspaces',
    component: () => import('@/views/Dashboard/ClaudeAudit/ClaudeAuditWorkspacesView.vue'),
    meta: { layout: 'app', permission: 'audit.read', developerOnly: true, title: 'Audit AI · Project & Artifact' },
  },
  {
    path: '/dashboard/claude-audit/settings',
    name: 'claude-audit-settings',
    component: () => import('@/views/Dashboard/ClaudeAudit/ClaudeAuditSettingsView.vue'),
    meta: { layout: 'app', permission: 'audit.read', developerOnly: true, title: 'Audit AI · Impor & Rules' },
  },
]
