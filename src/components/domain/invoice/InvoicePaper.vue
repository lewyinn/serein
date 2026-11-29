<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'

import { formatDate } from '@/lib/dates'
import { formatNumber, formatPercent, formatRupiah, MINUS } from '@/lib/money'
import { transactionService } from '@/services/transaction.service'
import type { Invoice, InvoicePaperData, PublicInvoice } from '@/types/invoice'

/** `variant="quotation"` memakai kertas yang sama untuk penawaran (judul & label tanggal berbeda). */
const props = withDefaults(
  defineProps<{
    data?: InvoicePaperData
    invoice?: Invoice | PublicInvoice
    logoUrl?: string | null
    variant?: 'invoice' | 'quotation'
    stampText?: string | null
  }>(),
  {
    data: undefined,
    invoice: undefined,
    logoUrl: null,
    variant: 'invoice',
    stampText: null,
  },
)
const isQuote = computed(() => props.variant === 'quotation')

function invoiceToPaper(inv: Invoice | PublicInvoice): InvoicePaperData {
  return {
    number: inv.number,
    status: inv.status,
    is_overdue: inv.is_overdue,
    issue_date: inv.issue_date,
    due_date: inv.due_date,
    issuer: inv.issuer,
    customer: inv.customer,
    items: (inv.items ?? []).map((it) => ({
      key: it.id,
      description: it.description,
      qty: it.qty,
      unit: it.unit ?? '',
      unit_price: it.unit_price,
      amount: it.amount,
    })),
    discount: inv.discount,
    taxes: (inv.taxes ?? []).map((t) => ({ key: t.id, name: t.name, rate: t.rate, mode: t.mode, amount: t.amount })),
    subtotal: inv.subtotal,
    discount_amount: inv.discount_amount,
    dpp: inv.dpp,
    total: inv.total,
    amount_paid: inv.status === 'void' ? 0 : inv.amount_paid,
    amount_due: inv.amount_due,
    notes: inv.notes,
    terms: inv.terms,
  }
}

const paper = computed<InvoicePaperData>(() => props.data ?? invoiceToPaper(props.invoice!))
const title = computed(() => (paper.value.number ? paper.value.number : 'DRAFT'))
const stamp = computed(() => {
  if (isQuote.value) return props.stampText
  if (paper.value.status === 'paid') return 'LUNAS'
  if (paper.value.status === 'void') return 'VOID'
  return null
})
const qtyText = (q: string) => {
  const n = Number(q)
  return Number.isFinite(n) ? new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n) : q
}
const money = (v: number | null | undefined) => (v === null || v === undefined ? '—' : formatRupiah(v))
const banks = computed(() => (paper.value.issuer.bank_accounts ?? []).filter((b) => b.bank || b.number))
const resolvedLogoUrl = ref<string | null>(null)
const logoBlobUrls: string[] = []
onUnmounted(() => {
  logoBlobUrls.forEach((url) => URL.revokeObjectURL(url))
})

watch(
  () => props.logoUrl,
  async (val) => {
    if (!val) {
      resolvedLogoUrl.value = null
      return
    }
    if (val.startsWith('data:') || val.startsWith('blob:') || val.startsWith('http') || val.startsWith('/')) {
      resolvedLogoUrl.value = val
      return
    }
    try {
      const url = await transactionService.fetchContentBlobUrl(`v1/attachments/${val}/content`)
      logoBlobUrls.push(url)
      resolvedLogoUrl.value = url
    } catch {
      resolvedLogoUrl.value = null
    }
  },
  { immediate: true },
)

const discountLabel = computed(() => {
  const d = paper.value.discount
  if (!d) return 'Diskon'
  return d.type === 'percent' ? `Diskon ${formatPercent(d.value, 2)}` : 'Diskon'
})
</script>

<template>
  <article
    class="invoice-paper relative mx-auto flex aspect-paper w-full max-w-paper flex-col gap-6 rounded-card bg-paper p-6 text-caption text-paper-ink shadow-lg sm:p-10 sm:text-label"
    :aria-label="`${isQuote ? 'Penawaran' : 'Invoice'} ${title}`"
  >
    <div
      v-if="stamp"
      class="pointer-events-none absolute right-8 top-24 rotate-12 rounded-control border-2 border-current px-3 py-1 text-h2 tracking-widest opacity-40"
      :class="stamp === 'LUNAS' || stamp === 'DITERIMA' ? 'text-income' : 'text-paper-muted'"
      aria-hidden="true"
    >
      {{ stamp }}
    </div>

    <header class="flex items-start justify-between gap-6">
      <div class="flex min-w-0 flex-col gap-2">
        <img v-if="resolvedLogoUrl" :src="resolvedLogoUrl" alt="" class="h-12 w-auto max-w-40 object-contain object-left" />
        <p class="text-body font-semibold">{{ paper.issuer.business_name || 'Nama bisnis Anda' }}</p>
        <p v-if="paper.issuer.address" class="whitespace-pre-line text-paper-muted">{{ paper.issuer.address }}</p>
        <p class="text-paper-muted">
          <span v-if="paper.issuer.email">{{ paper.issuer.email }}</span>
          <span v-if="paper.issuer.email && paper.issuer.phone"> · </span>
          <span v-if="paper.issuer.phone">{{ paper.issuer.phone }}</span>
        </p>
        <p v-if="paper.issuer.npwp" class="text-paper-muted">NPWP {{ paper.issuer.npwp }}</p>
      </div>
      <div class="flex shrink-0 flex-col items-end gap-1 text-right">
        <p class="text-h1 tracking-wide">{{ isQuote ? 'PENAWARAN' : 'INVOICE' }}</p>
        <p class="num font-semibold">{{ title }}</p>
        <dl class="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 text-paper-muted">
          <dt>{{ isQuote ? 'Tanggal' : 'Terbit' }}</dt>
          <dd class="num text-paper-ink">{{ formatDate(paper.issue_date) }}</dd>
          <dt>{{ isQuote ? 'Berlaku hingga' : 'Jatuh tempo' }}</dt>
          <dd class="num text-paper-ink">{{ formatDate(paper.due_date) }}</dd>
        </dl>
      </div>
    </header>

    <section class="flex flex-col gap-1 border-t border-paper-border pt-4">
      <p class="text-caption font-semibold uppercase tracking-wider text-paper-muted">{{ isQuote ? 'Ditujukan kepada' : 'Ditagihkan kepada' }}</p>
      <p class="font-semibold">{{ paper.customer.name || 'Nama pelanggan' }}</p>
      <p v-if="paper.customer.company">{{ paper.customer.company }}</p>
      <p v-if="paper.customer.address" class="whitespace-pre-line text-paper-muted">{{ paper.customer.address }}</p>
      <p v-if="paper.customer.email || paper.customer.phone" class="text-paper-muted">
        {{ [paper.customer.email, paper.customer.phone].filter(Boolean).join(' · ') }}
      </p>
      <p v-if="paper.customer.npwp" class="text-paper-muted">NPWP {{ paper.customer.npwp }}</p>
    </section>

    <section class="flex flex-col" aria-label="Item">
      <div class="grid grid-cols-12 gap-2 border-b border-paper-ink pb-2 font-semibold" role="row">
        <span class="col-span-6" role="columnheader">Deskripsi</span>
        <span class="col-span-2 text-right" role="columnheader">Qty</span>
        <span class="col-span-2 text-right" role="columnheader">Harga</span>
        <span class="col-span-2 text-right" role="columnheader">Jumlah</span>
      </div>
      <div v-for="it in paper.items" :key="it.key" class="grid grid-cols-12 gap-2 border-b border-paper-border py-2" role="row">
        <span class="col-span-6 break-words" role="cell">{{ it.description || '—' }}</span>
        <span class="num col-span-2 text-right" role="cell">{{ qtyText(it.qty) }}<span v-if="it.unit" class="text-paper-muted"> {{ it.unit }}</span></span>
        <span class="num col-span-2 text-right" role="cell">{{ formatNumber(it.unit_price) }}</span>
        <span class="num col-span-2 text-right" role="cell">{{ it.amount === null ? '—' : formatNumber(it.amount) }}</span>
      </div>
      <p v-if="!paper.items.length" class="py-4 text-center text-paper-muted">Belum ada item.</p>
    </section>

    <section class="ml-auto flex w-full max-w-xs flex-col gap-1" aria-label="Ringkasan">
      <div class="flex justify-between gap-4"><span>Subtotal</span><span class="num">{{ money(paper.subtotal) }}</span></div>
      <template v-if="paper.discount_amount">
        <div class="flex justify-between gap-4">
          <span>{{ discountLabel }}</span><span class="num">{{ MINUS }}{{ money(paper.discount_amount) }}</span>
        </div>
        <div class="flex justify-between gap-4"><span>DPP</span><span class="num">{{ money(paper.dpp) }}</span></div>
      </template>
      <div v-for="t in paper.taxes" :key="t.key" class="flex justify-between gap-4">
        <span>{{ t.name || 'Pajak' }} {{ formatPercent(t.rate, 2) }}</span>
        <span class="num">{{ t.mode === 'deduct' ? MINUS : '' }}{{ money(t.amount) }}</span>
      </div>
      <div class="mt-1 flex justify-between gap-4 border-t border-paper-ink pt-2 text-body font-semibold">
        <span>Total</span><span class="num">{{ money(paper.total) }}</span>
      </div>
      <template v-if="paper.amount_paid">
        <div class="flex justify-between gap-4 text-paper-muted"><span>Dibayar</span><span class="num">{{ MINUS }}{{ money(paper.amount_paid) }}</span></div>
        <div class="flex justify-between gap-4 font-semibold"><span>Sisa tagihan</span><span class="num">{{ money(paper.amount_due) }}</span></div>
      </template>
    </section>

    <footer class="mt-auto grid gap-4 border-t border-paper-border pt-4 sm:grid-cols-2">
      <div v-if="banks.length && !isQuote" class="flex flex-col gap-1">
        <p class="text-caption font-semibold uppercase tracking-wider text-paper-muted">Pembayaran ke</p>
        <p v-for="(b, i) in banks" :key="i">
          <span class="font-semibold">{{ b.bank }}</span> <span class="num">{{ b.number }}</span>
          <span v-if="b.holder" class="text-paper-muted"> a.n. {{ b.holder }}</span>
        </p>
      </div>
      <div v-if="paper.notes || paper.terms" class="flex flex-col gap-2">
        <p v-if="paper.notes" class="whitespace-pre-line">{{ paper.notes }}</p>
        <p v-if="paper.terms" class="whitespace-pre-line text-paper-muted">{{ paper.terms }}</p>
      </div>
    </footer>
  </article>
</template>
