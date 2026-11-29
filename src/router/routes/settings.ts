import type { RouteRecordRaw } from 'vue-router'

export const settingsRoutes: RouteRecordRaw[] = [
  { path: '/dashboard/settings', redirect: '/dashboard/settings/profile' },
  {
    path: '/dashboard/settings/profile',
    name: 'settings-profile',
    component: () => import('@/views/Dashboard/Settings/ProfileSettingsView.vue'),
    meta: { layout: 'app', title: 'Profil & keamanan' },
  },
  {
    path: '/dashboard/settings/general',
    name: 'settings-general',
    component: () => import('@/views/Dashboard/Settings/GeneralSettingsView.vue'),
    meta: { layout: 'app', permission: 'settings.manage', title: 'Pengaturan umum' },
  },
  {
    path: '/dashboard/settings/finance',
    name: 'settings-finance',
    component: () => import('@/views/Dashboard/Settings/FinanceSettingsView.vue'),
    meta: { layout: 'app', permission: 'settings.manage', title: 'Pengaturan keuangan' },
  },
  {
    path: '/dashboard/settings/invoice',
    name: 'settings-invoice',
    component: () => import('@/views/Dashboard/Settings/InvoiceSettingsView.vue'),
    meta: { layout: 'app', permission: 'settings.manage', title: 'Pengaturan invoice' },
  },
  {
    path: '/dashboard/settings/data',
    name: 'settings-data',
    component: () => import('@/views/Dashboard/Settings/DataSettingsView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Data' },
  },
  {
    path: '/dashboard/audit-logs',
    name: 'audit-logs',
    component: () => import('@/views/Dashboard/Settings/AuditLogView.vue'),
    meta: { layout: 'app', permission: 'audit.read', title: 'Audit log' },
  },
]
