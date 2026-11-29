import type { RouteRecordRaw } from 'vue-router'

export const errorRoutes: RouteRecordRaw[] = [
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('@/views/Error/ForbiddenView.vue'),
    meta: { layout: 'public', public: true, title: 'Akses ditolak' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/Error/NotFoundView.vue'),
    meta: { layout: 'public', public: true, title: 'Halaman tidak ditemukan' },
  },
]
