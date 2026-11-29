import type { RouteRecordRaw } from 'vue-router'

export const businessRoutes: RouteRecordRaw[] = [
  {
    path: '/dashboard/businesses',
    name: 'businesses',
    component: () => import('@/views/Dashboard/Business/BusinessListView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Kelola Bisnis' },
  },
]
