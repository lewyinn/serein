<script setup lang="ts">
import { PhDownloadSimple, PhPrinter } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import InvoicePaper from '@/components/domain/invoice/InvoicePaper.vue'
import { quotationStamp, quotationToPaper } from '@/components/domain/quotation/quotation-status'
import BrandMark from '@/components/shared/BrandMark.vue'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePublicQuotationQuery } from '@/composables/quotation/useQuotationQueries'
import { formatDate } from '@/lib/dates'
import { quotationService } from '@/services/quotation.service'

const route = useRoute()
const toast = useAppToast()
const token = computed(() => String(route.params.token ?? ''))
const publicQuery = usePublicQuotationQuery(token)

const quo = computed(() => publicQuery.data.value ?? null)
const paper = computed(() => (quo.value ? quotationToPaper(quo.value) : null))
const logoUrl = computed(() =>
  quo.value?.issuer.logo_attachment_id ? quotationService.publicLogoUrl(token.value) : null,
)

const status = computed(() => {
  const s = quo.value?.status
  if (s === 'accepted' || s === 'invoiced') return { label: 'Diterima', severity: 'success' as const }
  if (s === 'rejected') return { label: 'Ditolak', severity: 'secondary' as const }
  if (s === 'expired') return { label: 'Masa berlaku habis', severity: 'danger' as const }
  return { label: `Berlaku hingga ${formatDate(quo.value?.valid_until)}`, severity: 'info' as const }
})

let robots: HTMLMetaElement | null = null
onMounted(() => {
  robots = document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex, nofollow'
  document.head.appendChild(robots)
})
onBeforeUnmount(() => robots?.remove())

function print() {
  window.print()
}

const pdfLoading = ref(false)
async function downloadPdf() {
  if (!quo.value || pdfLoading.value) return
  pdfLoading.value = true
  try {
    const blob = await quotationService.downloadPublicPdf(token.value)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(quo.value.number ?? 'penawaran').replace(/\//g, '-')}.pdf`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (err) {
    toast.error('Gagal mengunduh PDF', err instanceof Error ? err.message : undefined)
  } finally {
    pdfLoading.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen flex-col items-center gap-6 bg-canvas px-4 py-6 md:py-10">
    <template v-if="quo && paper">
      <header class="print-hidden flex w-full max-w-paper flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="num font-mono text-label text-secondary">{{ quo.number ?? 'Penawaran' }}</span>
          <Tag :severity="status.severity" :value="status.label" />
        </div>
        <div class="flex gap-2">
          <Button label="Cetak" severity="secondary" outlined size="small" @click="print">
            <template #icon><PhPrinter class="size-4" aria-hidden="true" /></template>
          </Button>
          <Button label="Unduh PDF" size="small" :loading="pdfLoading" @click="downloadPdf">
            <template #icon><PhDownloadSimple class="size-4" aria-hidden="true" /></template>
          </Button>
        </div>
      </header>

      <main class="flex w-full justify-center">
        <InvoicePaper :data="paper" variant="quotation" :stamp-text="quotationStamp(quo.status)" :logo-url="logoUrl" />
      </main>
    </template>

    <div v-else-if="publicQuery.isError.value" class="my-auto w-full max-w-md">
      <Message severity="error">Link penawaran tidak ditemukan atau belum dikirim oleh pengirim.</Message>
    </div>

    <footer class="print-hidden mt-auto flex items-center gap-2 text-caption text-tertiary">
      <BrandMark size="sm" aria-hidden="true" />
      Dibuat dengan Serein
    </footer>
  </div>
</template>
