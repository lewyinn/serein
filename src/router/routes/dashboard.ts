import type { RouteRecordRaw } from 'vue-router'

export const dashboardRoutes: RouteRecordRaw[] = [
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('@/views/Dashboard/DashboardView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Dashboard Pribadi' },
  },
  {
    path: '/dashboard/personal',
    redirect: '/dashboard',
  },
  {
    path: '/dashboard/business',
    name: 'business-dashboard',
    component: () => import('@/views/Dashboard/DashboardView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Dashboard Bisnis' },
  },
]
