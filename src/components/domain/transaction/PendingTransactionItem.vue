<script setup lang="ts">
import { PhCheck, PhSkipForward } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import DatePicker from 'primevue/datepicker'
import InputNumber from 'primevue/inputnumber'
import Tag from 'primevue/tag'
import { computed, ref, watch } from 'vue'

import { useAppToast } from '@/composables/common/useAppToast'
import { categoryIcon } from '@/lib/category-icons'
import { formatRelativeDay, parseApiDate, toApiDate } from '@/lib/dates'
import { transactionKindTag } from '@/lib/tags'
import type { Transaction } from '@/types/transaction'

const props = withDefaults(defineProps<{ transaction: Transaction; canWrite?: boolean }>(), { canWrite: true })
const emit = defineEmits<{ confirm: [id: string, patch: { amount?: number; occurred_on?: string }]; skip: [id: string] }>()
const toast = useAppToast()

const amount = ref<number | null>(props.transaction.amount)
const date = ref<Date | null>(parseApiDate(props.transaction.occurred_on))
watch(
  () => props.transaction,
  (t) => {
    amount.value = t.amount
    date.value = parseApiDate(t.occurred_on)
  },
)

const valid = computed(() => !!amount.value && amount.value > 0 && !!date.value)

function onConfirm() {
  if (!valid.value) return
  const patch: { amount?: number; occurred_on?: string } = {}
  const t = props.transaction
  if (amount.value !== t.amount) patch.amount = Math.trunc(amount.value ?? 0)
  const d = toApiDate(date.value as Date)
  if (d !== t.occurred_on) patch.occurred_on = d
  toast.success('Transaksi dikonfirmasi', t.description || t.category_name || undefined)
  emit('confirm', t.id, patch)
}

function onSkip() {
  toast.info('Transaksi dilewati', props.transaction.description || props.transaction.category_name || undefined)
  emit('skip', props.transaction.id)
}

const idp = computed(() => `pt-${props.transaction.id}`)
const kind = computed(() => transactionKindTag(props.transaction.kind))
</script>

<template>
  <Card :pt="{ body: { class: 'gap-3' } }">
    <template #content>
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div class="flex min-w-0 flex-1 items-start gap-3">
          <component
            :is="categoryIcon(transaction.category_icon)"
            class="mt-0.5 size-5 shrink-0"
            :style="{ color: transaction.category_color || undefined }"
            aria-hidden="true"
          />
          <div class="flex min-w-0 flex-col gap-1">
            <span class="truncate font-semibold">{{ transaction.description || transaction.category_name || 'Transaksi terjadwal' }}</span>
            <span class="text-label text-secondary">
              {{ transaction.kind === 'transfer' ? `${transaction.account_name} → ${transaction.to_account_name}` : transaction.account_name }}
              · jatuh {{ formatRelativeDay(transaction.occurred_on).toLowerCase() }}
            </span>
            <div><Tag :severity="kind.severity" :value="kind.label" /></div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 lg:w-96">
          <div class="flex min-w-0 flex-col gap-1">
            <label :for="`${idp}-amount`" class="text-label text-secondary">Nominal</label>
            <InputNumber v-model="amount" :input-id="`${idp}-amount`" locale="id-ID" prefix="Rp " :max-fraction-digits="0" :min="0" input-class="num" fluid :disabled="!canWrite" :invalid="!amount" />
          </div>
          <div class="flex min-w-0 flex-col gap-1">
            <label :for="`${idp}-date`" class="text-label text-secondary">Tanggal</label>
            <DatePicker v-model="date" :input-id="`${idp}-date`" date-format="d M yy" fluid :disabled="!canWrite" :invalid="!date" />
          </div>
        </div>

        <div v-if="canWrite" class="flex gap-2">
          <Button label="Lewati" severity="secondary" outlined @click="onSkip">
            <template #icon><PhSkipForward class="size-4" aria-hidden="true" /></template>
          </Button>
          <Button label="Konfirmasi" :disabled="!valid" @click="onConfirm">
            <template #icon><PhCheck class="size-4" aria-hidden="true" /></template>
          </Button>
        </div>
      </div>
    </template>
  </Card>
</template>
