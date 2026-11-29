import {
  PhAddressBook,
  PhArrowsLeftRight,
  PhBank,
  PhBriefcase,
  PhBuildings,
  PhCalendarCheck,
  PhCalendarDots,
  PhChartBar,
  PhChatDots,
  PhClockCounterClockwise,
  PhDatabase,
  PhFaders,
  PhFileText,
  PhFolderLock,
  PhGearSix,
  PhKanban,
  PhListChecks,
  PhNotebook,
  PhPackage,
  PhRepeat,
  PhShieldCheck,
  PhShieldWarning,
  PhSignature,
  PhSlidersHorizontal,
  PhSquaresFour,
  PhTag,
  PhTimer,
  PhUser,
  PhUsers,
  PhWallet,
} from '@phosphor-icons/vue'
import type { Component } from 'vue'

import type { Permission } from '@/types/auth'

export type NavBadgeKey = 'pending' | 'pending_business' | 'overdue' | 'bills' | 'budget' | 'ai_danger' | 'ai_seats'
export type NavModuleKey = 'keuangan' | 'bisnis' | 'produktivitas' | 'audit_ai' | 'pengaturan'

export interface NavItem {
  label: string
  to: string
  icon: Component
  exact?: boolean
  matchPaths?: string[]
  matchPrefixes?: string[]
  badge?: NavBadgeKey
  permission?: Permission
  businessOnly?: boolean
  businessWorkspaceOnly?: boolean
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export interface NavModule {
  key: NavModuleKey
  label: string
  description: string
  icon: Component
  groups: NavGroup[]
  showWorkspace?: boolean
  pinnedBottom?: boolean
}

export const NAV_MODULES: NavModule[] = [
  {
    key: 'keuangan',
    label: 'Keuangan',
    description: 'Keuangan pribadi & rekening utama',
    icon: PhWallet,
    groups: [
      {
        label: 'Keuangan Pribadi',
        items: [
          {
            label: 'Dashboard Pribadi',
            to: '/dashboard',
            icon: PhSquaresFour,
            exact: true,
            matchPaths: ['/dashboard/personal'],
            permission: 'finance.read',
          },
          { label: 'Transaksi Pribadi', to: '/dashboard/transactions', icon: PhArrowsLeftRight, exact: true, permission: 'finance.read' },
          { label: 'Perlu Konfirmasi', to: '/dashboard/transactions/pending', icon: PhTimer, badge: 'pending', permission: 'finance.read' },
          {
            label: 'Jadwal Rutin',
            to: '/dashboard/schedules',
            icon: PhCalendarCheck,
            exact: true,
            matchPrefixes: ['/dashboard/schedules/'],
            permission: 'finance.read',
          },
        ],
      },
      {
        label: 'Rekening & Pos Utama',
        items: [
          { label: 'Akun & Saldo', to: '/dashboard/accounts', icon: PhBank, permission: 'finance.read' },
          { label: 'Kategori & Budget', to: '/dashboard/categories', icon: PhTag, badge: 'budget', permission: 'finance.read' },
        ],
      },
    ],
  },
  {
    key: 'bisnis',
    label: 'Bisnis',
    description: 'Keuangan & operasional per bisnis',
    icon: PhBriefcase,
    showWorkspace: true,
    groups: [
      {
        label: 'Keuangan Bisnis',
        items: [
          { label: 'Dashboard Bisnis', to: '/dashboard/business', icon: PhSquaresFour, exact: true, permission: 'finance.read' },
          { label: 'Transaksi Bisnis', to: '/dashboard/business/transactions', icon: PhArrowsLeftRight, exact: true, permission: 'finance.read' },
          { label: 'Konfirmasi Bisnis', to: '/dashboard/business/transactions/pending', icon: PhTimer, badge: 'pending_business', permission: 'finance.read' },
          {
            label: 'Jadwal Bisnis',
            to: '/dashboard/business/schedules',
            icon: PhCalendarCheck,
            exact: true,
            matchPrefixes: ['/dashboard/business/schedules/'],
            permission: 'finance.read',
          },
          { label: 'Laporan & Pajak', to: '/dashboard/business/reports', icon: PhChartBar, permission: 'finance.read' },
        ],
      },
      {
        label: 'Klien & Operasional',
        items: [
          { label: 'Klien & Vendor', to: '/dashboard/business/contacts', icon: PhAddressBook, permission: 'finance.read' },
          { label: 'Quotation', to: '/dashboard/quotations', icon: PhSignature, permission: 'invoice.read' },
          { label: 'Project', to: '/dashboard/projects', icon: PhKanban, permission: 'invoice.read' },
          { label: 'Invoice', to: '/dashboard/invoices', icon: PhFileText, badge: 'overdue', permission: 'invoice.read' },
          { label: 'Langganan & Platform', to: '/dashboard/subscriptions', icon: PhRepeat, badge: 'bills', permission: 'finance.read' },
          { label: 'Katalog Layanan', to: '/dashboard/business/services', icon: PhPackage, permission: 'finance.read' },
          { label: 'Kelola Bisnis', to: '/dashboard/businesses', icon: PhBuildings, permission: 'finance.read' },
        ],
      },
    ],
  },
  {
    key: 'produktivitas',
    label: 'Produktivitas',
    description: 'Agenda, target harian & catatan',
    icon: PhCalendarDots,
    groups: [
      {
        label: 'Ruang Fokus Pribadi',
        items: [
          { label: 'Kalender', to: '/dashboard/calendar', icon: PhCalendarDots },
          { label: 'To-do', to: '/dashboard/todos', icon: PhListChecks },
          { label: 'Notes', to: '/dashboard/notes', icon: PhNotebook },
        ],
      },
    ],
  },
  {
    key: 'audit_ai',
    label: 'Audit AI',
    description: 'Keamanan tim Claude & seat',
    icon: PhShieldWarning,
    groups: [
      {
        label: 'Monitoring & Risiko',
        items: [
          { label: 'Ringkasan & Trafik', to: '/dashboard/claude-audit', icon: PhShieldCheck, exact: true, permission: 'audit.read' },
          {
            label: 'Log Percakapan',
            to: '/dashboard/claude-audit/conversations',
            icon: PhChatDots,
            badge: 'ai_danger',
            permission: 'audit.read',
          },
          {
            label: 'Member & Seat',
            to: '/dashboard/claude-audit/members',
            icon: PhUsers,
            badge: 'ai_seats',
            permission: 'audit.read',
          },
        ],
      },
      {
        label: 'Workspace & Aturan',
        items: [
          { label: 'Project & Artifact', to: '/dashboard/claude-audit/workspaces', icon: PhFolderLock, permission: 'audit.read' },
          { label: 'Impor & Aturan', to: '/dashboard/claude-audit/settings', icon: PhFaders, permission: 'audit.read' },
        ],
      },
    ],
  },
  {
    key: 'pengaturan',
    label: 'Pengaturan',
    description: 'Preferensi akun, sistem & audit',
    icon: PhGearSix,
    pinnedBottom: true,
    groups: [
      {
        label: 'Preferensi',
        items: [
          { label: 'Profil & Keamanan', to: '/dashboard/settings/profile', icon: PhUser },
          { label: 'Umum', to: '/dashboard/settings/general', icon: PhSlidersHorizontal, permission: 'settings.manage' },
          { label: 'Keuangan', to: '/dashboard/settings/finance', icon: PhWallet, permission: 'settings.manage' },
          { label: 'Invoice', to: '/dashboard/settings/invoice', icon: PhFileText, permission: 'settings.manage' },
        ],
      },
      {
        label: 'Data & Sistem',
        items: [
          { label: 'Ekspor & Data', to: '/dashboard/settings/data', icon: PhDatabase, permission: 'finance.read' },
          { label: 'Audit Log', to: '/dashboard/audit-logs', icon: PhClockCounterClockwise, permission: 'audit.read' },
        ],
      },
    ],
  },
]

export const NAV_GROUPS: NavGroup[] = NAV_MODULES.filter((m) => !m.pinnedBottom).flatMap((m) => m.groups)
export const SETTINGS_ITEM: NavItem = { label: 'Pengaturan', to: '/dashboard/settings/profile', icon: PhGearSix }

export interface IndexedNavItem extends NavItem {
  moduleKey: NavModuleKey
  moduleLabel: string
}

export const ALL_NAV_ITEMS: IndexedNavItem[] = NAV_MODULES.flatMap((mod) =>
  mod.groups.flatMap((g) =>
    g.items.map((item) => ({
      ...item,
      moduleKey: mod.key,
      moduleLabel: mod.label,
    })),
  ),
)

export function isNavActive(item: NavItem, path: string): boolean {
  if (item.matchPaths?.includes(path)) return true
  if (item.matchPrefixes?.some((prefix) => path.startsWith(prefix))) return true
  if (item.exact) return path === item.to
  return path === item.to || path.startsWith(`${item.to}/`)
}

export function findModuleByPath(path: string): NavModule | undefined {
  return NAV_MODULES.find((mod) => mod.groups.some((g) => g.items.some((item) => isNavActive(item, path))))
}
