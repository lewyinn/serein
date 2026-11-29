<script setup lang="ts">
import Button from 'primevue/button'
import { ref, watch } from 'vue'

/** Item menu saran: slash command memakai `title`, mention memakai `label`. */
export interface SuggestionItem {
  title?: string
  label?: string
  hint?: string
}

const props = defineProps<{
  items: SuggestionItem[]
  command: (item: SuggestionItem) => void
}>()

const selected = ref(0)
watch(
  () => props.items,
  () => (selected.value = 0),
)

function pick(index: number) {
  const item = props.items[index]
  if (item) props.command(item)
}

/** Dipanggil plugin suggestion TipTap agar navigasi keyboard tetap di editor. */
function onKeyDown({ event }: { event: KeyboardEvent }): boolean {
  if (!props.items.length) return false
  if (event.key === 'ArrowDown') {
    selected.value = (selected.value + 1) % props.items.length
    return true
  }
  if (event.key === 'ArrowUp') {
    selected.value = (selected.value - 1 + props.items.length) % props.items.length
    return true
  }
  if (event.key === 'Enter' || event.key === 'Tab') {
    pick(selected.value)
    return true
  }
  return false
}

defineExpose({ onKeyDown })
</script>

<template>
  <div class="flex max-h-72 w-72 flex-col gap-0.5 overflow-y-auto rounded-card border border-border bg-surface p-1 shadow-lg" role="listbox">
    <p v-if="!items.length" class="px-3 py-2 text-label text-tertiary">Tidak ada hasil</p>
    <Button
      v-for="(item, i) in items"
      :key="`${i}-${item.title ?? item.label}`"
      text
      severity="secondary"
      size="small"
      role="option"
      :aria-selected="i === selected"
      :class="['justify-start', i === selected && 'bg-surface-muted']"
      @mouseenter="selected = i"
      @mousedown.prevent="pick(i)"
    >
      <span class="flex min-w-0 flex-1 items-center justify-between gap-3 text-left">
        <span class="truncate text-ink">{{ item.title ?? item.label }}</span>
        <span v-if="item.hint" class="shrink-0 text-caption text-tertiary">{{ item.hint }}</span>
      </span>
    </Button>
  </div>
</template>
