<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import { PhFileText, PhTrash } from '@phosphor-icons/vue'
import AutoComplete, { type AutoCompleteCompleteEvent } from 'primevue/autocomplete'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Drawer from 'primevue/drawer'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import Skeleton from 'primevue/skeleton'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import BlockEditor from '@/components/domain/editor/BlockEditor.vue'
import RRuleBuilder from '@/components/domain/schedule/RRuleBuilder.vue'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useDeleteTodoMutation, useUpdateTodoMutation } from '@/composables/todo/useTodoMutations'
import { useTodoQuery, useTodoTagsQuery } from '@/composables/todo/useTodoQueries'
import { formatDateTime, parseApiDate, toApiDate } from '@/lib/dates'
import { defaultRRuleState, fromRRule, type RRuleState, toRRule } from '@/lib/rrule'
import { TODO_PRIORITIES, TODO_STATUSES } from '@/lib/todos'
import type { RichDoc, TodoPatch, TodoPriority, TodoStatus } from '@/types/productivity'

const props = defineProps<{ todoId: string | null }>()
const emit = defineEmits<{ close: [] }>()

const visible = computed({
  get: () => !!props.todoId,
  set: (v) => !v && emit('close'),
})

const todoQuery = useTodoQuery(() => props.todoId)
const tagsQuery = useTodoTagsQuery()
const updateMut = useUpdateTodoMutation()
const deleteMut = useDeleteTodoMutation()
const ask = useAppConfirm()

const todo = computed(() => todoQuery.data.value ?? null)
const title = ref('')
const startDate = ref<Date | null>(null)
const dueDate = ref<Date | null>(null)
const dueTime = ref<Date | null>(null)
const tags = ref<string[]>([])
const recurring = ref(false)
const rule = ref<RRuleState>(defaultRRuleState())
let syncing = false

function timeToDate(hhmm: string | null): Date | null {
  if (!hhmm) return null
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date()
  d.setHours(h ?? 0, m ?? 0, 0, 0)
  return d
}
const pad = (n: number) => String(n).padStart(2, '0')

watch(
  () => todo.value?.id,
  () => {
    const t = todo.value
    if (!t) return
    syncing = true
    title.value = t.title
    startDate.value = parseApiDate(t.start_date)
    dueDate.value = parseApiDate(t.due_date)
    dueTime.value = timeToDate(t.due_time)
    tags.value = [...t.tags]
    recurring.value = !!t.rrule
    rule.value = (t.rrule && fromRRule(t.rrule)) || defaultRRuleState()
    queueMicrotask(() => (syncing = false))
  },
  { immediate: true },
)

function save(body: TodoPatch) {
  if (!props.todoId || syncing) return
  void updateMut.mutateAsync({ id: props.todoId, body })
}

function saveTitle() {
  const t = title.value.trim()
  if (t && t !== todo.value?.title) save({ title: t })
}

function saveStart() {
  if (!startDate.value) {
    save({ clear_start_date: true })
    return
  }
  const body: TodoPatch = { start_date: toApiDate(startDate.value) }
  if (dueDate.value && dueDate.value < startDate.value) {
    dueDate.value = startDate.value
    body.due_date = toApiDate(startDate.value)
  }
  save(body)
}

function saveDue() {
  if (!dueDate.value) {
    save({ clear_due_date: true })
    recurring.value = false
    return
  }
  const body: TodoPatch = { due_date: toApiDate(dueDate.value) }
  if (startDate.value && startDate.value > dueDate.value) {
    startDate.value = dueDate.value
    body.start_date = toApiDate(dueDate.value)
  }
  if (dueTime.value) body.due_time = `${pad(dueTime.value.getHours())}:${pad(dueTime.value.getMinutes())}`
  else body.clear_due_time = true
  save(body)
}

function saveTags(value: string[]) {
  tags.value = value
  save({ tags: value })
}

const tagSuggestions = ref<string[]>([])
function completeTags(e: AutoCompleteCompleteEvent) {
  const q = e.query.trim().toLowerCase()
  const known = (tagsQuery.data.value ?? []).filter((t) => t.includes(q) && !tags.value.includes(t))
  tagSuggestions.value = q && !known.includes(q) && !tags.value.includes(q) ? [q, ...known] : known
}

const saveRule = useDebounceFn(() => {
  if (!recurring.value) return save({ clear_rrule: true })
  const rr = toRRule(rule.value)
  if (rr) save({ rrule: rr })
}, 500)
watch([recurring, rule], () => {
  if (!syncing) void saveRule()
}, { deep: true })

const saveContent = useDebounceFn((doc: RichDoc) => save({ content: doc }), 800)

async function remove() {
  const t = todo.value
  if (!t) return
  const ok = await ask({ header: 'Hapus to-do?', message: `${t.title} akan dihapus permanen.`, acceptLabel: 'Hapus', danger: true })
  if (!ok) return
  await deleteMut.mutateAsync(t.id)
  emit('close')
}
</script>

<template>
  <Drawer v-model:visible="visible" position="right" :pt="{ root: { class: 'w-full md:w-drawer' } }">
    <template #header>
      <div class="flex flex-1 items-center justify-between gap-2 pr-2">
        <span class="text-h2">To-do</span>
        <Button v-if="todo" v-tooltip.bottom="'Hapus to-do'" text rounded severity="danger" size="small" aria-label="Hapus to-do" @click="remove">
          <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </template>
    <div v-if="todoQuery.isPending.value" class="flex flex-col gap-3">
      <Skeleton class="h-10" />
      <Skeleton class="h-24" />
      <Skeleton class="h-48" />
    </div>
    <div v-else-if="todo" class="flex flex-col gap-5">
      <InputText v-model="title" aria-label="Judul to-do" maxlength="200" class="text-h2" @blur="saveTitle" @keydown.enter="saveTitle" />

      <div class="flex flex-col gap-1.5">
        <span class="text-label text-secondary">Status</span>
        <SelectButton
          :model-value="todo.status"
          :options="TODO_STATUSES"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          aria-label="Status"
          @update:model-value="save({ status: $event as TodoStatus })"
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="todo-priority" class="text-label text-secondary">Prioritas</label>
          <Select
            :model-value="todo.priority"
            input-id="todo-priority"
            :options="TODO_PRIORITIES"
            option-label="label"
            option-value="value"
            fluid
            @update:model-value="save({ priority: $event as TodoPriority })"
          />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="todo-tags" class="text-label text-secondary">Tag</label>
          <AutoComplete
            :model-value="tags"
            input-id="todo-tags"
            multiple
            :suggestions="tagSuggestions"
            placeholder="Ketik lalu Enter"
            fluid
            @complete="completeTags"
            @update:model-value="saveTags(($event as string[]) ?? [])"
          />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="todo-start" class="text-label text-secondary">Tanggal mulai</label>
          <DatePicker v-model="startDate" input-id="todo-start" date-format="d M yy" show-icon icon-display="input" show-button-bar fluid @update:model-value="saveStart" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="todo-due" class="text-label text-secondary">Tanggal selesai / tenggat</label>
          <DatePicker v-model="dueDate" input-id="todo-due" :min-date="startDate ?? undefined" date-format="d M yy" show-icon icon-display="input" show-button-bar fluid @update:model-value="saveDue" />
        </div>
        <div class="flex flex-col gap-1.5 sm:col-span-2">
          <label for="todo-time" class="text-label text-secondary">Jam (opsional)</label>
          <DatePicker v-model="dueTime" input-id="todo-time" time-only hour-format="24" :disabled="!dueDate" show-button-bar fluid @update:model-value="saveDue" />
        </div>
      </div>

      <div class="flex flex-col gap-3 rounded-card border border-border p-3">
        <div class="flex items-center justify-between gap-3">
          <label for="todo-recurring" class="text-label">Ulangi to-do ini</label>
          <ToggleSwitch v-model="recurring" input-id="todo-recurring" :disabled="!dueDate" />
        </div>
        <p v-if="!dueDate" class="text-caption text-tertiary">Isi tenggat dulu untuk membuat to-do berulang.</p>
        <template v-else-if="recurring">
          <RRuleBuilder v-model="rule" />
          <p class="text-caption text-tertiary">Saat selesai, to-do berikutnya dibuat otomatis{{ todo.rule_text ? ` (${todo.rule_text})` : '' }}.</p>
        </template>
      </div>

      <RouterLink v-if="todo.note_id" :to="`/dashboard/notes/${todo.note_id}`" class="flex items-center gap-2 text-label text-secondary">
        <PhFileText class="size-4" aria-hidden="true" /> Buka catatan asal
      </RouterLink>

      <div class="flex flex-col gap-1.5">
        <span class="text-label text-secondary">Catatan</span>
        <div class="rounded-card border border-border p-3">
          <BlockEditor :key="todo.id" :model-value="todo.content" placeholder="Detail, langkah, atau tautan… ketik '/' atau '@'" @update:model-value="saveContent" />
        </div>
      </div>

      <p class="text-caption text-tertiary">Dibuat {{ formatDateTime(todo.created_at) }}</p>
    </div>
  </Drawer>
</template>
