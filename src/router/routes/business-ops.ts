import type { RouteRecordRaw } from 'vue-router'

/** Operasional bisnis: klien & vendor, katalog layanan, quotation, laporan. */
export const businessOpsRoutes: RouteRecordRaw[] = [
  {
    path: '/dashboard/business/contacts',
    name: 'business-contacts',
    component: () => import('@/views/Dashboard/Contact/ContactListView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Klien & Vendor' },
  },
  {
    path: '/dashboard/business/services',
    name: 'business-services',
    component: () => import('@/views/Dashboard/Catalog/CatalogListView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Katalog Layanan' },
  },
  {
    path: '/dashboard/business/reports',
    name: 'business-reports',
    component: () => import('@/views/Dashboard/Report/BusinessReportView.vue'),
    meta: { layout: 'app', permission: 'finance.read', title: 'Laporan & Pajak' },
  },
  {
    path: '/dashboard/quotations',
    name: 'quotations',
    component: () => import('@/views/Dashboard/Quotation/QuotationListView.vue'),
    meta: { layout: 'app', permission: 'invoice.read', title: 'Quotation' },
  },
  {
    path: '/dashboard/quotations/new',
    name: 'quotation-new',
    component: () => import('@/views/Dashboard/Quotation/QuotationEditorView.vue'),
    meta: { layout: 'app', permission: 'invoice.write', title: 'Quotation baru' },
  },
  {
    path: '/dashboard/quotations/:id',
    name: 'quotation-detail',
    component: () => import('@/views/Dashboard/Quotation/QuotationDetailView.vue'),
    meta: { layout: 'app', permission: 'invoice.read', title: 'Quotation' },
  },
  {
    path: '/dashboard/quotations/:id/edit',
    name: 'quotation-edit',
    component: () => import('@/views/Dashboard/Quotation/QuotationEditorView.vue'),
    meta: { layout: 'app', permission: 'invoice.write', title: 'Edit quotation' },
  },
  {
    path: '/q/:token',
    name: 'public-quotation',
    component: () => import('@/views/Dashboard/Quotation/PublicQuotationView.vue'),
    meta: { layout: 'none', public: true, title: 'Penawaran' },
  },
]
