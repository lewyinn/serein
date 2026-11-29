import type { RouteRecordRaw } from 'vue-router'

export const scheduleRoutes: RouteRecordRaw[] = [
  {
    path: '/dashboard/schedules',
    name: 'schedules',
    component: () => import('@/views/Dashboard/Schedule/ScheduleListView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Jadwal Pribadi' },
  },
  {
    path: '/dashboard/schedules/new',
    name: 'schedule-new',
    component: () => import('@/views/Dashboard/Schedule/ScheduleFormView.vue'),
    meta: { layout: 'app', permission: 'finance.write', title: 'Jadwal Pribadi Baru' },
  },
  {
    path: '/dashboard/schedules/:id',
    name: 'schedule-edit',
    component: () => import('@/views/Dashboard/Schedule/ScheduleFormView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Jadwal Pribadi' },
  },
  {
    path: '/dashboard/business/schedules',
    name: 'business-schedules',
    component: () => import('@/views/Dashboard/Schedule/ScheduleListView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Jadwal Bisnis' },
  },
  {
    path: '/dashboard/business/schedules/new',
    name: 'business-schedule-new',
    component: () => import('@/views/Dashboard/Schedule/ScheduleFormView.vue'),
    meta: { layout: 'app', permission: 'finance.write', title: 'Jadwal Bisnis Baru' },
  },
  {
    path: '/dashboard/business/schedules/:id',
    name: 'business-schedule-edit',
    component: () => import('@/views/Dashboard/Schedule/ScheduleFormView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Jadwal Bisnis' },
  },
]
