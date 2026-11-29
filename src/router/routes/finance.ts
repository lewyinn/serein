import type { RouteRecordRaw } from 'vue-router'

export const financeRoutes: RouteRecordRaw[] = [
  {
    path: '/dashboard/accounts',
    name: 'accounts',
    component: () => import('@/views/Dashboard/Account/AccountListView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Akun' },
  },
  {
    path: '/dashboard/accounts/:id',
    name: 'account-detail',
    component: () => import('@/views/Dashboard/Account/AccountDetailView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Detail akun' },
  },
  {
    path: '/dashboard/categories',
    name: 'categories',
    component: () => import('@/views/Dashboard/Category/CategoryListView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Kategori' },
  },
]
