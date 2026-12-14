<script setup lang="ts">
import { PhCalendarDots, PhFileText, PhRepeat, PhTrash } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Tag from 'primevue/tag'
import { computed } from 'vue'

import { formatDate, formatRelativeDay } from '@/lib/dates'
import { isOverdue, priorityMeta } from '@/lib/todos'
import type { Todo } from '@/types/productivity'

const props = defineProps<{ todo: Todo }>()
const emit = defineEmits<{ toggle: [done: boolean]; open: []; remove: [] }>()

const done = computed(() => props.todo.status === 'done')
const prio = computed(() => priorityMeta(props.todo.priority))
const overdue = computed(() => isOverdue(props.todo))
</script>

<template>
  <div class="group flex items-start gap-3 rounded-control px-2 py-2 hover:bg-surface-muted focus-within:bg-surface-muted">
    <Checkbox
      :model-value="done"
      binary
      :input-id="`todo-${todo.id}`"
      :aria-label="done ? `Tandai ${todo.title} belum selesai` : `Selesaikan ${todo.title}`"
      class="mt-0.5"
      @update:model-value="emit('toggle', !!$event)"
    />
    <div
      class="flex min-w-0 flex-1 cursor-pointer flex-col gap-1"
      role="button"
      tabindex="0"
      @click="emit('open')"
      @keydown.enter.prevent="emit('open')"
      @keydown.space.prevent="emit('open')"
    >
      <span :class="['truncate', done ? 'text-tertiary line-through' : 'text-ink']">{{ todo.title }}</span>
      <span class="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-secondary">
        <span v-if="todo.start_date || todo.due_date" :class="['flex items-center gap-1', overdue && 'text-expense']">
          <PhCalendarDots class="size-3.5" aria-hidden="true" />
          <template v-if="todo.start_date && todo.due_date && todo.start_date !== todo.due_date">
            {{ formatDate(todo.start_date) }} – {{ formatDate(todo.due_date) }}<template v-if="todo.due_time">, {{ todo.due_time }}</template>
            <span class="text-tertiary">· {{ formatRelativeDay(todo.due_date) }}</span>
          </template>
          <template v-else-if="todo.due_date">
            {{ formatDate(todo.due_date) }}<template v-if="todo.due_time">, {{ todo.due_time }}</template>
            <span class="text-tertiary">· {{ formatRelativeDay(todo.due_date) }}</span>
          </template>
          <template v-else-if="todo.start_date">
            Mulai {{ formatDate(todo.start_date) }}
          </template>
        </span>
        <span v-if="todo.rrule" class="flex items-center gap-1" :title="todo.rule_text">
          <PhRepeat class="size-3.5" aria-hidden="true" />{{ todo.rule_text }}
        </span>
        <span v-if="todo.note_id" class="flex items-center gap-1"><PhFileText class="size-3.5" aria-hidden="true" />Dari catatan</span>
        <span v-for="tag in todo.tags" :key="tag" class="text-tertiary">#{{ tag }}</span>
      </span>
    </div>
    <div class="flex shrink-0 items-center gap-1 self-center">
      <Tag v-if="todo.priority !== 'none'" :severity="prio.severity" :value="prio.label" />
      <Button
        v-tooltip.left="'Hapus'"
        text
        rounded
        severity="secondary"
        size="small"
        class="transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
        :aria-label="`Hapus ${todo.title}`"
        @click="emit('remove')"
      >
        <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>
  </div>
</template>
