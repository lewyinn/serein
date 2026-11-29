import type { RouteRecordRaw } from 'vue-router'

export const productivityRoutes: RouteRecordRaw[] = [
  {
    path: '/dashboard/calendar',
    name: 'calendar',
    component: () => import('@/views/Dashboard/Calendar/CalendarView.vue'),
    meta: { layout: 'app', title: 'Kalender' },
  },
  {
    path: '/dashboard/todos',
    name: 'todos',
    component: () => import('@/views/Dashboard/Todo/TodoView.vue'),
    meta: { layout: 'app', title: 'To-do' },
  },
  {
    path: '/dashboard/notes/:id?',
    name: 'notes',
    component: () => import('@/views/Dashboard/Notes/NotesView.vue'),
    meta: { layout: 'app', title: 'Notes' },
  },
]
