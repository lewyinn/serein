<script setup lang="ts">
import Card from 'primevue/card'
import Timeline from 'primevue/timeline'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { formatDate, formatDateTime } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { Quotation } from '@/types/quotation'

const props = defineProps<{ quotation: Quotation }>()

const timeline = computed(() => {
  const q = props.quotation
  const events: Array<{ at: string; label: string; detail?: string }> = [{ at: q.created_at, label: 'Draft dibuat' }]
  if (q.sent_at) events.push({ at: q.sent_at, label: 'Dikirim ke klien', detail: q.number ?? undefined })
  if (q.decided_at && (q.status === 'accepted' || q.status === 'rejected')) {
    events.push({ at: q.decided_at, label: q.status === 'accepted' ? 'Diterima klien' : 'Ditolak klien' })
  }
  if (q.status === 'invoiced') events.push({ at: q.updated_at, label: 'Dijadikan invoice' })
  return events.sort((a, b) => a.at.localeCompare(b.at))
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <Card>
      <template #title><h2 class="text-h2">Ringkasan</h2></template>
      <template #content>
        <dl class="grid grid-cols-2 gap-x-4 gap-y-3 text-label">
          <div class="col-span-2 flex flex-col gap-0.5">
            <dt class="text-caption text-tertiary">Total penawaran</dt>
            <dd class="num text-h1 text-ink">{{ formatRupiah(quotation.total) }}</dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-caption text-tertiary">Bisnis</dt>
            <dd class="text-ink">{{ quotation.business_name || '—' }}</dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-caption text-tertiary">Berlaku hingga</dt>
            <dd :class="quotation.is_expired ? 'text-expense' : 'text-ink'">{{ formatDate(quotation.valid_until) }}</dd>
          </div>
          <div v-if="quotation.converted_invoice_id" class="flex flex-col gap-0.5">
            <dt class="text-caption text-tertiary">Invoice</dt>
            <dd>
              <RouterLink :to="`/dashboard/invoices/${quotation.converted_invoice_id}`" class="rounded-control text-accent hover:underline">Lihat invoice</RouterLink>
            </dd>
          </div>
          <div v-if="quotation.converted_project_id || quotation.project_id" class="flex flex-col gap-0.5">
            <dt class="text-caption text-tertiary">Project</dt>
            <dd>
              <RouterLink :to="`/dashboard/projects/${quotation.converted_project_id ?? quotation.project_id}`" class="rounded-control text-accent hover:underline">Lihat project</RouterLink>
            </dd>
          </div>
        </dl>
      </template>
    </Card>

    <Card>
      <template #title><h2 class="text-h2">Aktivitas</h2></template>
      <template #content>
        <Timeline :value="timeline" :pt="{ eventOpposite: { class: 'hidden' } }">
          <template #content="{ item }">
            <div class="flex flex-col pb-3">
              <span class="text-label font-semibold">{{ item.label }}</span>
              <span class="text-caption text-tertiary">{{ formatDateTime(item.at) }}<template v-if="item.detail"> · {{ item.detail }}</template></span>
            </div>
          </template>
        </Timeline>
        <p v-if="quotation.is_expired" class="text-caption text-warning">Masa berlaku sudah lewat. Klien belum memberi jawaban.</p>
      </template>
    </Card>
  </div>
</template>
