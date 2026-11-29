import type { RouteRecordRaw } from 'vue-router'

export const authRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/Auth/LoginView.vue'),
    meta: { layout: 'auth', public: true, guestOnly: true, title: 'Masuk' },
  },
  // Tujuan pengalihan server setelah login Google berhasil. Guard memulihkan sesi dari cookie,
  // lalu meneruskan ke dashboard (atau ke halaman login bila sesi tidak terbentuk).
  // Penanda login=google dipakai App.vue untuk menampilkan toast sambutan.
  { path: '/auth/callback', redirect: { name: 'dashboard', query: { login: 'google' } } },
]
