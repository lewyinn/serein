<script setup lang="ts">
import { PhDownloadSimple, PhPrinter } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import InvoicePaper from '@/components/domain/invoice/InvoicePaper.vue'
import BrandMark from '@/components/shared/BrandMark.vue'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePublicInvoiceQuery } from '@/composables/invoice/useInvoiceQueries'
import { invoiceService } from '@/services/invoice.service'

const route = useRoute()
const toast = useAppToast()
const token = computed(() => String(route.params.token ?? ''))
const publicQuery = usePublicInvoiceQuery(token)

const inv = computed(() => publicQuery.data.value ?? null)
const logoUrl = computed(() =>
  inv.value?.issuer.logo_attachment_id ? invoiceService.publicLogoUrl(token.value) : null,
)

const status = computed(() => {
  const s = inv.value?.status
  if (s === 'paid') return { label: 'Lunas', severity: 'success' as const }
  if (s === 'void') return { label: 'Dibatalkan', severity: 'secondary' as const }
  if (inv.value?.is_overdue) return { label: 'Lewat jatuh tempo', severity: 'danger' as const }
  return { label: 'Belum lunas', severity: 'warn' as const }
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
  if (!inv.value || pdfLoading.value) return
  pdfLoading.value = true
  try {
    const blob = await invoiceService.downloadPublicPdf(token.value)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(inv.value.number ?? 'invoice').replace(/\//g, '-')}.pdf`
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
    <template v-if="inv">
      <header class="print-hidden flex w-full max-w-paper flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="num font-mono text-label text-secondary">{{ inv.number ?? 'Invoice' }}</span>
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
        <InvoicePaper :invoice="inv" :logo-url="logoUrl" />
      </main>
    </template>

    <div v-else-if="publicQuery.isError.value" class="my-auto w-full max-w-md">
      <Message severity="error">Link invoice tidak ditemukan atau sudah dicabut oleh pengirim.</Message>
    </div>

    <footer class="print-hidden mt-auto flex items-center gap-2 text-caption text-tertiary">
      <BrandMark size="sm" aria-hidden="true" />
      Dibuat dengan Serein
    </footer>
  </div>
</template>
