import type { RouteRecordRaw } from 'vue-router'

export const transactionRoutes: RouteRecordRaw[] = [
  {
    path: '/dashboard/transactions',
    name: 'transactions',
    component: () => import('@/views/Dashboard/Transaction/TransactionListView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Transaksi Pribadi' },
  },
  {
    path: '/dashboard/transactions/pending',
    name: 'transactions-pending',
    component: () => import('@/views/Dashboard/Transaction/PendingTransactionsView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Konfirmasi Transaksi Pribadi' },
  },
  {
    path: '/dashboard/business/transactions',
    name: 'business-transactions',
    component: () => import('@/views/Dashboard/Transaction/TransactionListView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Transaksi Bisnis' },
  },
  {
    path: '/dashboard/business/transactions/pending',
    name: 'business-transactions-pending',
    component: () => import('@/views/Dashboard/Transaction/PendingTransactionsView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Konfirmasi Transaksi Bisnis' },
  },
]
