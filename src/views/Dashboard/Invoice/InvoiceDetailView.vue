<script setup lang="ts">
import {
  PhArrowLeft,
  PhCopy,
  PhDotsThreeVertical,
  PhDownloadSimple,
  PhHandCoins,
  PhLinkSimple,
  PhLinkSimpleBreak,
  PhPaperPlaneTilt,
  PhPencilSimple,
  PhProhibit,
  PhTrash,
} from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Menu from 'primevue/menu'
import type { MenuItem } from 'primevue/menuitem'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import InvoicePaper from '@/components/domain/invoice/InvoicePaper.vue'
import InvoiceSidePanel from '@/components/domain/invoice/InvoiceSidePanel.vue'
import PaymentDialog from '@/components/domain/invoice/PaymentDialog.vue'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import {
  useCreateInvoiceMutation,
  useDeleteInvoiceMutation,
  useRevokeShareLinkMutation,
  useShareLinkMutation,
  useUpdateInvoiceMutation,
} from '@/composables/invoice/useInvoiceMutations'
import { useInvoiceQuery } from '@/composables/invoice/useInvoiceQueries'
import { canEditInvoice, canReceivePayment } from '@/lib/invoice-status'
import { invoiceStatusTag, OVERDUE_TAG } from '@/lib/tags'
import { invoiceService } from '@/services/invoice.service'
import type { InvoicePayment } from '@/types/invoice'

const route = useRoute()
const router = useRouter()
const { can } = usePermission()
const canWrite = computed(() => can('invoice.write'))
const ask = useAppConfirm()
const toast = useAppToast()

const id = computed(() => String(route.params.id ?? ''))
const detailQuery = useInvoiceQuery(id)
const createMut = useCreateInvoiceMutation()
const updateMut = useUpdateInvoiceMutation()
const deleteMut = useDeleteInvoiceMutation()
const shareMut = useShareLinkMutation()
const revokeMut = useRevokeShareLinkMutation()

const inv = computed(() => detailQuery.data.value?.invoice ?? null)
const etag = computed(() => detailQuery.data.value?.etag ?? null)
const logoUrl = computed(() => inv.value?.issuer.logo_attachment_id ?? null)

usePageHeader(
  () => inv.value?.number ?? (inv.value ? 'Draft invoice' : 'Invoice'),
  () => (inv.value ? inv.value.customer.name : ''),
)

const paymentOpen = ref(false)
const pdfLoading = ref(false)

async function issue() {
  if (!inv.value) return
  const ok = await ask({
    header: 'Terbitkan invoice?',
    message: 'Nomor invoice akan diberikan dan tidak bisa diubah. Invoice siap dikirim ke pelanggan.',
    acceptLabel: 'Terbitkan',
  })
  if (!ok) return
  await updateMut.mutateAsync({ id: inv.value.id, body: { status: 'sent' }, etag: etag.value })
  toast.success('Invoice diterbitkan')
}

async function voidInvoice() {
  if (!inv.value) return
  const ok = await ask({
    header: 'Batalkan (void) invoice?',
    message: 'Invoice tidak lagi dihitung sebagai piutang. Nomornya tetap tercatat dan tindakan ini tidak bisa dibatalkan.',
    acceptLabel: 'Void',
    danger: true,
  })
  if (!ok) return
  await updateMut.mutateAsync({ id: inv.value.id, body: { status: 'void' }, etag: etag.value })
  toast.info('Invoice dibatalkan')
}

async function doDuplicate() {
  if (!inv.value) return
  const created = await createMut.mutateAsync({ source_invoice_id: inv.value.id, business_id: inv.value.business_id ?? undefined })
  toast.success('Invoice diduplikat sebagai draft')
  await router.push(`/dashboard/invoices/${created.invoice.id}/edit`)
}

async function deleteDraft() {
  if (!inv.value) return
  const ok = await ask({ header: 'Hapus draft invoice?', message: 'Draft ini akan dihapus permanen.', acceptLabel: 'Hapus', danger: true })
  if (!ok) return
  await deleteMut.mutateAsync(inv.value.id)
  await router.push('/dashboard/invoices')
}

async function shareLink() {
  if (!inv.value) return
  const res = await shareMut.mutateAsync(inv.value.id)
  const url = `${window.location.origin}/i/${res.public_token}`
  try {
    await navigator.clipboard.writeText(url)
    toast.success('Link publik disalin', url)
  } catch {
    toast.info('Link publik', url)
  }
}

async function revokeLink() {
  if (!inv.value) return
  const ok = await ask({ header: 'Cabut link publik?', message: 'Siapa pun yang memegang link lama tidak bisa membukanya lagi.', acceptLabel: 'Cabut', danger: true })
  if (!ok) return
  await revokeMut.mutateAsync(inv.value.id)
}

async function downloadPdf() {
  if (!inv.value || pdfLoading.value) return
  pdfLoading.value = true
  try {
    const blob = await invoiceService.downloadPdf(inv.value.id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(inv.value.number ?? 'DRAFT-invoice').replace(/\//g, '-')}.pdf`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (err) {
    toast.error('Gagal mengunduh PDF', err instanceof Error ? err.message : undefined)
  } finally {
    pdfLoading.value = false
  }
}

function onPaid(_payment: InvoicePayment) {}
function onDeletePayment(_paymentId: string) {}

const menu = ref<InstanceType<typeof Menu> | null>(null)
const menuItems = computed<MenuItem[]>(() => {
  const i = inv.value
  if (!i || !canWrite.value) return []
  const items: MenuItem[] = []
  if (canEditInvoice(i)) items.push({ label: 'Edit', iconComponent: PhPencilSimple, command: () => router.push(`/dashboard/invoices/${i.id}/edit`) })
  items.push({ label: 'Duplikat', iconComponent: PhCopy, command: doDuplicate })
  if (i.public_token) items.push({ label: 'Cabut link publik', iconComponent: PhLinkSimpleBreak, command: revokeLink })
  if (i.status !== 'draft' && i.status !== 'void') items.push({ separator: true }, { label: 'Void', iconComponent: PhProhibit, command: voidInvoice })
  if (i.status === 'draft') items.push({ separator: true }, { label: 'Hapus draft', iconComponent: PhTrash, command: deleteDraft })
  return items
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <Button as="router-link" to="/dashboard/invoices" label="Semua invoice" text severity="secondary">
        <template #icon><PhArrowLeft class="size-4" aria-hidden="true" /></template>
      </Button>
      <div v-if="inv" class="flex flex-wrap items-center gap-2">
        <Button label="Unduh PDF" severity="secondary" outlined :loading="pdfLoading" @click="downloadPdf">
          <template #icon><PhDownloadSimple class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button v-if="canWrite && inv.status !== 'draft' && inv.status !== 'void'" label="Salin link publik" severity="secondary" outlined :loading="shareMut.isPending.value" @click="shareLink">
          <template #icon><PhLinkSimple class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button v-if="canWrite && inv.status === 'draft'" label="Edit" severity="secondary" outlined @click="router.push(`/dashboard/invoices/${inv.id}/edit`)">
          <template #icon><PhPencilSimple class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button v-if="canWrite && inv.status === 'draft'" label="Terbitkan" severity="warn" :loading="updateMut.isPending.value" @click="issue">
          <template #icon><PhPaperPlaneTilt class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button v-if="canWrite && canReceivePayment(inv)" label="Catat pembayaran" @click="paymentOpen = true">
          <template #icon><PhHandCoins class="size-4" aria-hidden="true" /></template>
        </Button>
        <template v-if="menuItems.length">
          <Button text rounded severity="secondary" aria-label="Aksi lain" aria-haspopup="menu" @click="menu?.toggle($event)">
            <template #icon><PhDotsThreeVertical class="size-4" aria-hidden="true" /></template>
          </Button>
          <Menu ref="menu" :model="menuItems" popup>
            <template #itemicon="{ item }">
              <component :is="item.iconComponent" class="size-4" aria-hidden="true" />
            </template>
          </Menu>
        </template>
      </div>
    </div>

    <template v-if="inv">
      <div class="flex flex-wrap items-center gap-2">
        <span class="num font-mono text-h2">{{ inv.number ?? 'DRAFT' }}</span>
        <Tag :severity="invoiceStatusTag(inv.status).severity" :value="invoiceStatusTag(inv.status).label" />
        <Tag v-if="inv.is_overdue && inv.status !== 'overdue'" :severity="OVERDUE_TAG.severity" :value="OVERDUE_TAG.label" />
        <RouterLink v-if="inv.project_id" :to="`/dashboard/projects/${inv.project_id}`" class="rounded-control text-label text-secondary hover:text-ink">
          Project: {{ inv.project_name || 'lihat' }}
        </RouterLink>
        <RouterLink v-if="inv.quotation_id" :to="`/dashboard/quotations/${inv.quotation_id}`" class="rounded-control text-label text-secondary hover:text-ink">
          Dari quotation
        </RouterLink>
      </div>

      <div class="grid items-start gap-4 xl:grid-cols-3">
        <div class="min-w-0 rounded-panel bg-surface-sunken p-3 sm:p-6 xl:col-span-2">
          <InvoicePaper :invoice="inv" :logo-url="logoUrl" />
        </div>
        <InvoiceSidePanel :invoice="inv" :can-write="canWrite" class="xl:sticky xl:top-4" @delete-payment="onDeletePayment" />
      </div>
    </template>

    <PaymentDialog v-if="inv" v-model:visible="paymentOpen" :invoice="inv" @paid="onPaid" />
  </div>
</template>
