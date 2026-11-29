<script setup lang="ts">
import {
  PhArrowCounterClockwise,
  PhArrowLeft,
  PhCheck,
  PhDotsThreeVertical,
  PhDownloadSimple,
  PhLinkSimple,
  PhPaperPlaneTilt,
  PhPencilSimple,
  PhReceipt,
  PhTrash,
  PhX,
} from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Menu from 'primevue/menu'
import type { MenuItem } from 'primevue/menuitem'
import Message from 'primevue/message'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import InvoicePaper from '@/components/domain/invoice/InvoicePaper.vue'
import QuotationConvertDialog from '@/components/domain/quotation/QuotationConvertDialog.vue'
import QuotationSidePanel from '@/components/domain/quotation/QuotationSidePanel.vue'
import { canConvertQuotation, quotationStamp, quotationStatusTag, quotationToPaper } from '@/components/domain/quotation/quotation-status'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import {
  useDeleteQuotationMutation,
  useSendQuotationMutation,
  useSetQuotationStatusMutation,
} from '@/composables/quotation/useQuotationMutations'
import { useQuotationQuery } from '@/composables/quotation/useQuotationQueries'
import { quotationService } from '@/services/quotation.service'
import type { QuotationConvertResult } from '@/types/quotation'

const route = useRoute()
const router = useRouter()
const { can } = usePermission()
const canWrite = computed(() => can('invoice.write'))
const ask = useAppConfirm()
const toast = useAppToast()

const id = computed(() => String(route.params.id ?? ''))
const detailQuery = useQuotationQuery(id)
const sendMut = useSendQuotationMutation()
const statusMut = useSetQuotationStatusMutation()
const deleteMut = useDeleteQuotationMutation()

const quo = computed(() => detailQuery.data.value?.quotation ?? null)
const paper = computed(() => (quo.value ? quotationToPaper(quo.value) : null))
const status = computed(() => quotationStatusTag(quo.value?.status))

usePageHeader(
  () => quo.value?.number ?? (quo.value ? 'Draft quotation' : 'Quotation'),
  () => quo.value?.customer.name ?? '',
)

const publicUrl = computed(() => (quo.value?.public_token ? `${window.location.origin}/q/${quo.value.public_token}` : null))
const decidable = computed(() => quo.value?.status === 'sent' || quo.value?.status === 'expired')

async function send() {
  if (!quo.value) return
  const ok = await ask({
    header: 'Kirim quotation?',
    message: 'Nomor quotation dan link publik akan dibuat. Setelah dikirim, isinya tidak bisa diubah lagi.',
    acceptLabel: 'Kirim',
  })
  if (!ok) return
  try {
    await sendMut.mutateAsync(quo.value.id)
    toast.success('Quotation dikirim', 'Salin link publik lalu bagikan ke klien.')
  } catch (err) {
    toast.error(err, 'Gagal mengirim quotation')
  }
}

function setStatus(next: 'accepted' | 'rejected' | 'sent') {
  if (quo.value) statusMut.mutate({ id: quo.value.id, status: next })
}

async function copyLink() {
  const url = publicUrl.value
  if (!url) return
  try {
    await navigator.clipboard.writeText(url)
    toast.success('Link publik disalin', url)
  } catch {
    toast.info('Link publik', url)
  }
}

async function remove() {
  if (!quo.value) return
  const ok = await ask({ header: 'Hapus draft quotation?', message: 'Draft ini akan dihapus permanen.', acceptLabel: 'Hapus', danger: true })
  if (!ok) return
  await deleteMut.mutateAsync(quo.value.id).catch(() => undefined)
  if (deleteMut.isSuccess.value) await router.push('/dashboard/quotations')
}

const pdfLoading = ref(false)
async function downloadPdf() {
  if (!quo.value || pdfLoading.value) return
  pdfLoading.value = true
  try {
    const blob = await quotationService.downloadPdf(quo.value.id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(quo.value.number ?? 'DRAFT-quotation').replace(/\//g, '-')}.pdf`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (err) {
    toast.error('Gagal mengunduh PDF', err instanceof Error ? err.message : undefined)
  } finally {
    pdfLoading.value = false
  }
}

const convertOpen = ref(false)
function onConverted(result: QuotationConvertResult) {
  toast.success('Draft invoice dibuat', result.project_id ? 'Project baru juga sudah dibuat.' : undefined)
  void router.push(`/dashboard/invoices/${result.invoice_id}`)
}

const menu = ref<InstanceType<typeof Menu> | null>(null)
const menuItems = computed<MenuItem[]>(() => {
  const q = quo.value
  if (!q || !canWrite.value) return []
  const items: MenuItem[] = []
  if (q.status === 'accepted') items.push({ label: 'Tandai ditolak', iconComponent: PhX, command: () => setStatus('rejected') })
  if (q.status === 'rejected') items.push({ label: 'Tandai diterima', iconComponent: PhCheck, command: () => setStatus('accepted') })
  if (q.status === 'accepted' || q.status === 'rejected') items.push({ label: 'Kembalikan ke terkirim', iconComponent: PhArrowCounterClockwise, command: () => setStatus('sent') })
  if (q.status === 'draft') items.push({ label: 'Hapus draft', iconComponent: PhTrash, command: remove })
  return items
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <Button as="router-link" to="/dashboard/quotations" label="Semua quotation" text severity="secondary">
        <template #icon><PhArrowLeft class="size-4" aria-hidden="true" /></template>
      </Button>
      <div v-if="quo" class="flex flex-wrap items-center gap-2">
        <Button label="Unduh PDF" severity="secondary" outlined :loading="pdfLoading" @click="downloadPdf">
          <template #icon><PhDownloadSimple class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button v-if="publicUrl" label="Salin link publik" severity="secondary" outlined @click="copyLink">
          <template #icon><PhLinkSimple class="size-4" aria-hidden="true" /></template>
        </Button>
        <template v-if="canWrite">
          <Button v-if="quo.status === 'draft'" label="Edit" severity="secondary" outlined @click="router.push(`/dashboard/quotations/${quo.id}/edit`)">
            <template #icon><PhPencilSimple class="size-4" aria-hidden="true" /></template>
          </Button>
          <Button v-if="quo.status === 'draft'" label="Kirim" severity="warn" :loading="sendMut.isPending.value" @click="send">
            <template #icon><PhPaperPlaneTilt class="size-4" aria-hidden="true" /></template>
          </Button>
          <template v-if="decidable">
            <Button label="Tandai ditolak" severity="secondary" outlined :loading="statusMut.isPending.value" @click="setStatus('rejected')">
              <template #icon><PhX class="size-4" aria-hidden="true" /></template>
            </Button>
            <Button label="Tandai diterima" severity="secondary" outlined :loading="statusMut.isPending.value" @click="setStatus('accepted')">
              <template #icon><PhCheck class="size-4" aria-hidden="true" /></template>
            </Button>
          </template>
          <Button v-if="canConvertQuotation(quo)" label="Jadikan invoice" @click="convertOpen = true">
            <template #icon><PhReceipt class="size-4" aria-hidden="true" /></template>
          </Button>
        </template>
        <Button v-if="quo.converted_invoice_id" label="Lihat invoice" @click="router.push(`/dashboard/invoices/${quo.converted_invoice_id}`)">
          <template #icon><PhReceipt class="size-4" aria-hidden="true" /></template>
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

    <Message v-if="detailQuery.isError.value" severity="error">Quotation tidak ditemukan atau gagal dimuat.</Message>

    <div v-else-if="!quo" class="grid gap-4 xl:grid-cols-3">
      <Skeleton class="h-96 xl:col-span-2" />
      <Skeleton class="h-64" />
    </div>

    <template v-else>
      <div class="flex flex-wrap items-center gap-2">
        <span class="num font-mono text-h2">{{ quo.number ?? 'DRAFT' }}</span>
        <Tag :severity="status.severity" :value="status.label" />
        <RouterLink v-if="quo.contact_id" :to="{ path: '/dashboard/business/contacts', query: { open: quo.contact_id } }" class="rounded-control text-label text-secondary hover:text-ink">
          Klien: {{ quo.customer.name }}
        </RouterLink>
      </div>
      <Message v-if="quo.status === 'draft'" severity="info" size="small">
        Draft belum bisa dilihat klien. Kirim quotation untuk membuat nomor dan link publik.
      </Message>

      <div class="grid items-start gap-4 xl:grid-cols-3">
        <div class="min-w-0 rounded-panel bg-surface-sunken p-3 sm:p-6 xl:col-span-2">
          <InvoicePaper
            v-if="paper"
            :data="paper"
            :logo-url="quo.issuer.logo_attachment_id ?? null"
            variant="quotation"
            :stamp-text="quotationStamp(quo.status)"
          />
        </div>
        <QuotationSidePanel :quotation="quo" class="xl:sticky xl:top-4" />
      </div>
    </template>

    <QuotationConvertDialog v-if="quo" v-model:visible="convertOpen" :quotation="quo" @converted="onConverted" />
  </div>
</template>
