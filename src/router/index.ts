import { createRouter, createWebHistory } from 'vue-router'

import type { Permission } from '@/types/auth'

import { authRoutes } from './routes/auth'
import { businessRoutes } from './routes/business'
import { businessOpsRoutes } from './routes/business-ops'
import { claudeAuditRoutes } from './routes/claude-audit'
import { dashboardRoutes } from './routes/dashboard'
import { devRoutes } from './routes/dev'
import { errorRoutes } from './routes/error'
import { financeRoutes } from './routes/finance'
import { invoiceRoutes } from './routes/invoice'
import { landingRoutes } from './routes/landing'
import { productivityRoutes } from './routes/productivity'
import { scheduleRoutes } from './routes/schedule'
import { settingsRoutes } from './routes/settings'
import { subscriptionRoutes } from './routes/subscription'
import { transactionRoutes } from './routes/transaction'

export type LayoutName = 'app' | 'auth' | 'public' | 'none'

declare module 'vue-router' {
  interface RouteMeta {
    layout?: LayoutName
    public?: boolean
    guestOnly?: boolean
    permission?: Permission
    /** Halaman khusus pemilik; akun demo diarahkan ke halaman "tidak diizinkan". */
    developerOnly?: boolean
    title?: string
  }
}

const APP_NAME = 'Serein'

function documentTitle(title?: string): string {
  return title ? `${title} · ${APP_NAME}` : `${APP_NAME} — Keuangan dan kerjaan, jadi jelas`
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    ...landingRoutes,
    ...authRoutes,
    ...dashboardRoutes,
    ...transactionRoutes,
    ...financeRoutes,
    ...scheduleRoutes,
    ...invoiceRoutes,
    ...subscriptionRoutes,
    ...businessRoutes,
    ...businessOpsRoutes,
    ...productivityRoutes,
    ...claudeAuditRoutes,
    ...settingsRoutes,
    ...devRoutes,
    ...errorRoutes,
  ],
  scrollBehavior(to, _from, saved) {
    if (saved) return saved
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

router.afterEach((to) => {
  document.title = documentTitle(to.meta.title)
})

export default router
