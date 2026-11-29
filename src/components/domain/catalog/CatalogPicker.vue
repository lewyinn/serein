<script setup lang="ts">
import { PhBookOpen } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Listbox from 'primevue/listbox'
import Popover from 'primevue/popover'
import { computed, useTemplateRef } from 'vue'

import { useCatalogQuery } from '@/composables/bizops/useBizOpsQueries'
import { formatRupiah } from '@/lib/money'
import type { CatalogService } from '@/types/bizops'

/**
 * Tombol "Ambil dari katalog": membuka daftar layanan aktif lalu memancarkan item yang dipilih.
 * Tanpa `label`, tampil sebagai tombol ikon (untuk baris item).
 */
withDefaults(defineProps<{ label?: string; ariaLabel?: string; disabled?: boolean }>(), {
  label: undefined,
  ariaLabel: 'Ambil dari katalog',
  disabled: false,
})
const emit = defineEmits<{ pick: [item: CatalogService] }>()

const popover = useTemplateRef<InstanceType<typeof Popover>>('popover')
const catalogQuery = useCatalogQuery()
const items = computed(() => (catalogQuery.data.value ?? []).filter((s) => !s.archived_at))
const options = computed(() => items.value.map((s) => ({ ...s, search: `${s.code} ${s.name} ${s.description}` })))

function toggle(event: Event) {
  popover.value?.toggle(event)
}
function onPick(id: string | null) {
  const item = items.value.find((s) => s.id === id)
  if (!item) return
  emit('pick', item)
  popover.value?.hide()
}
</script>

<template>
  <Button
    v-tooltip.top="label ? undefined : ariaLabel"
    :label="label"
    :aria-label="ariaLabel"
    aria-haspopup="listbox"
    text
    :rounded="!label"
    size="small"
    severity="secondary"
    :disabled="disabled"
    @click="toggle"
  >
    <template #icon><PhBookOpen class="size-4" aria-hidden="true" /></template>
  </Button>
  <Popover ref="popover">
    <div class="flex w-80 max-w-full flex-col gap-2">
      <p class="text-label font-semibold text-ink">Ambil dari katalog</p>
      <Listbox
        :model-value="null"
        :options="options"
        option-label="name"
        option-value="id"
        filter
        filter-placeholder="Cari kode atau nama layanan"
        :filter-fields="['search']"
        empty-message="Katalog masih kosong. Tambahkan di menu Katalog Layanan."
        empty-filter-message="Layanan tidak ditemukan"
        scroll-height="16rem"
        :aria-label="ariaLabel"
        @update:model-value="onPick"
      >
        <template #option="{ option }">
          <div class="flex w-full min-w-0 items-start justify-between gap-3">
            <div class="flex min-w-0 flex-col">
              <span class="truncate">
                <span v-if="option.code" class="font-mono text-caption text-tertiary">{{ option.code }} · </span>{{ option.name }}
              </span>
              <span v-if="option.description" class="truncate text-caption text-tertiary">{{ option.description }}</span>
            </div>
            <span class="num shrink-0 text-label text-secondary">{{ formatRupiah(option.unit_price) }}<span class="text-tertiary">/{{ option.unit || 'paket' }}</span></span>
          </div>
        </template>
      </Listbox>
    </div>
  </Popover>
</template>
