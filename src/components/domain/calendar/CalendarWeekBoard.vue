<script setup lang="ts">
import { format, isToday, isWeekend } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import { PhClock, PhPlus } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Skeleton from 'primevue/skeleton'
import { computed, ref } from 'vue'

import { compareEvents, eventAmountText, isEventDone, SOURCE_LABELS } from '@/lib/calendar'
import { toApiDate } from '@/lib/dates'
import type { CalendarEvent } from '@/types/productivity'

const props = defineProps<{ days: Date[]; events: CalendarEvent[]; loading: boolean }>()
const emit = defineEmits<{ open: [event: CalendarEvent]; add: [date: Date]; move: [event: CalendarEvent, date: Date] }>()

const columns = computed(() => {
  const byDate = new Map<string, CalendarEvent[]>()
  for (const e of props.events) {
    const list = byDate.get(e.date) ?? []
    list.push(e)
    byDate.set(e.date, list)
  }
  return props.days.map((day) => {
    const items = (byDate.get(toApiDate(day)) ?? []).sort(compareEvents)
    return {
      key: toApiDate(day),
      day,
      today: isToday(day),
      weekend: isWeekend(day),
      weekday: format(day, 'EEE', { locale: idLocale }),
      dayNumber: format(day, 'd'),
      month: format(day, 'MMM', { locale: idLocale }),
      items,
      open: items.filter((e) => !isEventDone(e)).length,
    }
  })
})

// Seret-lepas hanya untuk to-do; sumber lain dibuka di modulnya masing-masing.
const dragging = ref<CalendarEvent | null>(null)
const overKey = ref<string | null>(null)

function onDragStart(e: DragEvent, ev: CalendarEvent) {
  if (!ev.editable) return
  dragging.value = ev
  e.dataTransfer?.setData('text/plain', ev.id)
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
function onDragEnd() {
  dragging.value = null
  overKey.value = null
}
function onDrop(day: Date) {
  const ev = dragging.value
  onDragEnd()
  if (ev && ev.date !== toApiDate(day)) emit('move', ev, day)
}
</script>

<template>
  <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
    <section
      v-for="col in columns"
      :key="col.key"
      :aria-label="`${col.weekday} ${col.dayNumber} ${col.month}, ${col.items.length} item`"
      :class="[
        'flex min-h-56 flex-col rounded-card border bg-surface transition-colors',
        col.today ? 'border-accent' : 'border-border',
        overKey === col.key && 'bg-surface-muted',
      ]"
      @dragover.prevent="dragging && (overKey = col.key)"
      @dragleave="overKey === col.key && (overKey = null)"
      @drop.prevent="onDrop(col.day)"
    >
      <header class="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
        <div class="flex items-baseline gap-2">
          <span
            :class="[
              'flex size-8 items-center justify-center rounded-full text-h2 num',
              col.today ? 'bg-accent text-on-ink' : col.weekend ? 'text-tertiary' : 'text-ink',
            ]"
          >{{ col.dayNumber }}</span>
          <span class="flex flex-col">
            <span :class="['text-label capitalize', col.today ? 'text-accent-ink' : 'text-secondary']">{{ col.today ? 'Hari ini' : col.weekday }}</span>
            <span class="text-caption text-tertiary capitalize">{{ col.month }}</span>
          </span>
        </div>
        <span v-if="col.open" class="rounded-chip bg-surface-muted px-1.5 text-caption text-secondary num">{{ col.open }}</span>
      </header>

      <div class="flex flex-1 flex-col gap-1.5 p-2">
        <template v-if="loading">
          <Skeleton v-for="i in 2" :key="i" class="h-12" />
        </template>
        <template v-else>
          <div
            v-for="ev in col.items"
            :key="ev.id"
            role="button"
            tabindex="0"
            :draggable="ev.editable"
            :aria-label="`${SOURCE_LABELS[ev.source]}: ${ev.title}${ev.time ? `, ${ev.time}` : ''}`"
            :class="[
              'group flex cursor-pointer gap-2 rounded-control border border-border bg-canvas p-2 transition-colors hover:border-border-strong hover:bg-surface-muted',
              isEventDone(ev) && 'opacity-60',
              dragging?.id === ev.id && 'opacity-40',
            ]"
            @click="emit('open', ev)"
            @keydown.enter.prevent="emit('open', ev)"
            @keydown.space.prevent="emit('open', ev)"
            @dragstart="onDragStart($event, ev)"
            @dragend="onDragEnd"
          >
            <span :class="['w-1 shrink-0 self-stretch rounded-full', `cal-dot-${ev.source}`]" aria-hidden="true" />
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span :class="['line-clamp-2 text-label', isEventDone(ev) ? 'text-tertiary line-through' : 'text-ink']">{{ ev.title }}</span>
              <span class="flex flex-wrap items-center gap-x-2 text-caption text-tertiary">
                <span v-if="ev.time" class="flex items-center gap-1 num"><PhClock class="size-3" aria-hidden="true" />{{ ev.time }}</span>
                <span>{{ SOURCE_LABELS[ev.source] }}</span>
                <span v-if="eventAmountText(ev)" class="num text-secondary">{{ eventAmountText(ev) }}</span>
              </span>
            </span>
          </div>
          <p v-if="!col.items.length" class="px-1 py-2 text-caption text-tertiary">Kosong</p>
        </template>
      </div>

      <Button
        text
        severity="secondary"
        size="small"
        label="Tambah"
        class="m-2 mt-0 justify-start"
        :aria-label="`Tambah to-do ${col.weekday} ${col.dayNumber} ${col.month}`"
        @click="emit('add', col.day)"
      >
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </section>
  </div>
</template>
