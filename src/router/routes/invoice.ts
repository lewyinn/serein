import type { RouteRecordRaw } from 'vue-router'

export const invoiceRoutes: RouteRecordRaw[] = [
  {
    path: '/dashboard/projects',
    name: 'projects',
    component: () => import('@/views/Dashboard/Project/ProjectListView.vue'),
    meta: { layout: 'app', permission: 'invoice.read', title: 'Project' },
  },
  {
    path: '/dashboard/projects/:id',
    name: 'project-detail',
    component: () => import('@/views/Dashboard/Project/ProjectDetailView.vue'),
    meta: { layout: 'app', permission: 'invoice.read', title: 'Project' },
  },
  {
    path: '/dashboard/invoices',
    name: 'invoices',
    component: () => import('@/views/Dashboard/Invoice/InvoiceListView.vue'),
    meta: { layout: 'app', permission: 'invoice.read', title: 'Invoice' },
  },
  {
    path: '/dashboard/invoices/new',
    name: 'invoice-new',
    component: () => import('@/views/Dashboard/Invoice/InvoiceEditorView.vue'),
    meta: { layout: 'app', permission: 'invoice.write', title: 'Invoice baru' },
  },
  {
    path: '/dashboard/invoices/:id',
    name: 'invoice-detail',
    component: () => import('@/views/Dashboard/Invoice/InvoiceDetailView.vue'),
    meta: { layout: 'app', permission: 'invoice.read', title: 'Invoice' },
  },
  {
    path: '/dashboard/invoices/:id/edit',
    name: 'invoice-edit',
    component: () => import('@/views/Dashboard/Invoice/InvoiceEditorView.vue'),
    meta: { layout: 'app', permission: 'invoice.write', title: 'Edit invoice' },
  },
  {
    path: '/i/:token',
    name: 'public-invoice',
    component: () => import('@/views/Dashboard/Invoice/PublicInvoiceView.vue'),
    meta: { layout: 'none', public: true, title: 'Invoice' },
  },
]
