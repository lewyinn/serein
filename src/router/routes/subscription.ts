import type { RouteRecordRaw } from 'vue-router'

export const subscriptionRoutes: RouteRecordRaw[] = [
  {
    path: '/dashboard/subscriptions',
    name: 'subscriptions',
    component: () => import('@/views/Dashboard/Subscription/SubscriptionListView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Langganan & Platform' },
  },
]
