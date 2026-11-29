<script setup lang="ts">
import { PhArchive, PhDotsThreeVertical, PhPencilSimple, PhScales, PhTrash, PhTrayArrowUp } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Chart from 'primevue/chart'
import Menu from 'primevue/menu'
import type { MenuItem } from 'primevue/menuitem'
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import { accountTypeMeta, balanceLabel } from '@/lib/accounts'
import { cssVar, sparklineOptions, withAlpha } from '@/lib/chart'
import { formatRupiah } from '@/lib/money'
import type { Account } from '@/types/account'

import AccountUsageTag from './AccountUsageTag.vue'

const props = withDefaults(defineProps<{ account: Account; trend?: number[]; canWrite?: boolean; showUsage?: boolean }>(), {
  trend: undefined,
  canWrite: true,
  showUsage: false,
})
const emit = defineEmits<{ edit: []; reconcile: []; archive: []; restore: []; remove: [] }>()

const meta = computed(() => accountTypeMeta(props.account.type))
const balance = computed(() => balanceLabel(props.account.type, props.account.current_balance))
const archived = computed(() => !!props.account.archived_at)
const color = computed(() => props.account.color || cssVar('--chart-1'))

const chartData = computed(() => {
  if (!props.trend?.length) return null
  return {
    labels: props.trend.map((_, i) => i),
    datasets: [{ data: props.trend, borderColor: color.value, backgroundColor: withAlpha(color.value, 0.12), fill: true }],
  }
})
const chartOptions = sparklineOptions()

const menu = ref<InstanceType<typeof Menu> | null>(null)
const menuItems = computed<MenuItem[]>(() =>
  archived.value
    ? [
        { label: 'Pulihkan', iconComponent: PhTrayArrowUp, command: () => emit('restore') },
        { label: 'Hapus permanen', iconComponent: PhTrash, command: () => emit('remove') },
      ]
    : [
        { label: 'Sesuaikan saldo', iconComponent: PhScales, command: () => emit('reconcile') },
        { label: 'Ubah', iconComponent: PhPencilSimple, command: () => emit('edit') },
        { label: 'Arsipkan', iconComponent: PhArchive, command: () => emit('archive') },
      ],
)
</script>

<template>
  <Card :class="['h-full', archived && 'opacity-70']">
    <template #content>
      <div class="flex flex-col gap-3">
        <div class="flex items-start justify-between gap-2">
          <RouterLink :to="`/dashboard/accounts/${account.id}`" class="flex min-w-0 items-center gap-2 rounded-control">
            <span class="flex size-8 shrink-0 items-center justify-center rounded-control bg-surface-muted" :style="{ color }">
              <component :is="meta.icon" class="size-4" aria-hidden="true" />
            </span>
            <span class="flex min-w-0 flex-col">
              <span class="truncate font-semibold">{{ account.name }}</span>
              <span class="text-caption text-tertiary">{{ meta.label }}</span>
            </span>
          </RouterLink>
          <template v-if="canWrite">
            <Button text rounded severity="secondary" size="small" :aria-label="`Aksi untuk ${account.name}`" aria-haspopup="menu" @click="menu?.toggle($event)">
              <template #icon><PhDotsThreeVertical class="size-4" aria-hidden="true" /></template>
            </Button>
            <Menu ref="menu" :model="menuItems" popup>
              <template #itemicon="{ item }">
                <component :is="item.iconComponent" class="size-4" aria-hidden="true" />
              </template>
            </Menu>
          </template>
        </div>

        <div v-if="showUsage" class="flex min-w-0">
          <AccountUsageTag :account="account" />
        </div>

        <div class="flex items-end justify-between gap-3">
          <div class="flex min-w-0 flex-col">
            <span class="text-caption text-tertiary">{{ balance.label }}</span>
            <span :class="['num truncate text-h1', balance.amount < 0 && 'text-expense']">{{ formatRupiah(balance.amount) }}</span>
          </div>
          <div v-if="chartData" class="h-10 w-24 shrink-0" aria-hidden="true">
            <Chart type="line" :data="chartData" :options="chartOptions" class="h-full w-full" />
          </div>
        </div>
      </div>
    </template>
  </Card>
</template>
