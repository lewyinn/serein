import type { RouteRecordRaw } from 'vue-router'

export const devRoutes: RouteRecordRaw[] = [
  {
    path: '/_ui',
    name: 'ui-catalog',
    component: () => import('@/views/Dev/UiCatalogView.vue'),
    meta: { layout: 'none', public: true, title: 'Katalog UI' },
  },
]
