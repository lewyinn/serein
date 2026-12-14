<script setup lang="ts">
import { PhCalendarDots, PhRepeat } from '@phosphor-icons/vue'
import Badge from 'primevue/badge'
import Card from 'primevue/card'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'

import { formatDate } from '@/lib/dates'
import { isOverdue, priorityMeta, TODO_STATUSES } from '@/lib/todos'
import type { Todo, TodoStatus } from '@/types/productivity'

const props = defineProps<{ todos: Todo[]; loading: boolean }>()
const emit = defineEmits<{ open: [todo: Todo]; move: [status: TodoStatus, ids: string[]] }>()

const columns = computed(() =>
  TODO_STATUSES.map((s) => ({
    ...s,
    items: props.todos.filter((t) => t.status === s.value).sort((a, b) => a.position - b.position),
  })),
)

const dragId = ref<string | null>(null)
const overColumn = ref<TodoStatus | null>(null)
const overIndex = ref<number | null>(null)

function onDragStart(e: DragEvent, todo: Todo) {
  dragId.value = todo.id
  e.dataTransfer?.setData('text/plain', todo.id)
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}

function onDragOver(e: DragEvent, status: TodoStatus, index: number) {
  e.preventDefault()
  overColumn.value = status
  overIndex.value = index
}

function onDrop(status: TodoStatus) {
  const id = dragId.value
  const col = columns.value.find((c) => c.value === status)
  if (!id || !col) return reset()
  const ids = col.items.map((t) => t.id).filter((x) => x !== id)
  const at = Math.min(overIndex.value ?? ids.length, ids.length)
  ids.splice(at, 0, id)
  emit('move', status, ids)
  reset()
}

function reset() {
  dragId.value = null
  overColumn.value = null
  overIndex.value = null
}

/** Alternatif keyboard untuk drag: Alt + panah kiri/kanan memindah kartu antar kolom. */
function onCardKey(e: KeyboardEvent, todo: Todo) {
  if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
  const idx = TODO_STATUSES.findIndex((s) => s.value === todo.status)
  const target = TODO_STATUSES[idx + (e.key === 'ArrowRight' ? 1 : -1)]
  if (!target) return
  e.preventDefault()
  const col = columns.value.find((c) => c.value === target.value)
  emit('move', target.value, [...(col?.items.map((t) => t.id) ?? []), todo.id])
}
</script>

<template>
  <div class="flex gap-4 overflow-x-auto pb-2" aria-label="Board to-do">
    <template v-if="loading && !todos.length">
      <Skeleton v-for="i in 3" :key="i" class="h-80 w-72 shrink-0 rounded-card" />
    </template>
    <section
      v-for="col in columns"
      v-else
      :key="col.value"
      :class="['flex w-80 shrink-0 flex-col gap-2 rounded-card bg-surface-muted p-2', overColumn === col.value && 'ring-1 ring-accent']"
      :aria-label="`Kolom ${col.label}`"
      @dragover="onDragOver($event, col.value, col.items.length)"
      @drop.prevent="onDrop(col.value)"
      @dragleave.self="overColumn = null"
    >
      <header class="flex items-center justify-between px-2 py-1">
        <h3 class="text-label">{{ col.label }}</h3>
        <Badge :value="col.items.length" severity="secondary" />
      </header>
      <p v-if="!col.items.length" class="px-2 py-6 text-center text-caption text-tertiary">Seret kartu ke sini</p>
      <div
        v-for="(t, i) in col.items"
        :key="t.id"
        draggable="true"
        tabindex="0"
        :aria-label="`${t.title}. Enter untuk membuka, Alt + panah untuk pindah kolom`"
        :class="['cursor-grab rounded-card', dragId === t.id && 'opacity-50']"
        @dragstart="onDragStart($event, t)"
        @dragend="reset"
        @dragover.stop="onDragOver($event, col.value, i)"
        @click="emit('open', t)"
        @keydown.enter.prevent="emit('open', t)"
        @keydown="onCardKey($event, t)"
      >
        <Card>
          <template #content>
            <div class="flex flex-col gap-2">
              <span :class="['text-label', t.status === 'done' ? 'text-tertiary line-through' : 'text-ink']">{{ t.title }}</span>
              <div class="flex flex-wrap items-center gap-2 text-caption text-secondary">
                <span v-if="t.start_date || t.due_date" :class="['flex items-center gap-1', isOverdue(t) && 'text-expense']">
                  <PhCalendarDots class="size-3.5" aria-hidden="true" />
                  <template v-if="t.start_date && t.due_date && t.start_date !== t.due_date">
                    {{ formatDate(t.start_date) }} – {{ formatDate(t.due_date) }}
                  </template>
                  <template v-else-if="t.due_date">{{ formatDate(t.due_date) }}</template>
                  <template v-else-if="t.start_date">Mulai {{ formatDate(t.start_date) }}</template>
                </span>
                <PhRepeat v-if="t.rrule" class="size-3.5" aria-label="Berulang" />
                <Tag v-if="t.priority !== 'none'" :severity="priorityMeta(t.priority).severity" :value="priorityMeta(t.priority).label" />
                <span v-for="tag in t.tags" :key="tag" class="text-tertiary">#{{ tag }}</span>
              </div>
            </div>
          </template>
        </Card>
      </div>
    </section>
  </div>
</template>
