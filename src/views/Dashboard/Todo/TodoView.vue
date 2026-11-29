<script setup lang="ts">
import { PhListChecks, PhMagnifyingGlass, PhPlus } from '@phosphor-icons/vue'
import { refDebounced } from '@vueuse/core'
import Button from 'primevue/button'
import Card from 'primevue/card'
import DatePicker from 'primevue/datepicker'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Skeleton from 'primevue/skeleton'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import Tabs from 'primevue/tabs'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import TodoBoard from '@/components/domain/todo/TodoBoard.vue'
import TodoDrawer from '@/components/domain/todo/TodoDrawer.vue'
import TodoRow from '@/components/domain/todo/TodoRow.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import QueryErrorState from '@/components/shared/QueryErrorState.vue'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useCreateTodoMutation, useDeleteTodoMutation, useReorderTodosMutation, useUpdateTodoMutation } from '@/composables/todo/useTodoMutations'
import { useTodosQuery, useTodoTagsQuery } from '@/composables/todo/useTodoQueries'
import { toApiDate } from '@/lib/dates'
import { groupTodos, TODO_GROUP_LABELS, TODO_PRIORITIES } from '@/lib/todos'
import type { Todo, TodoFilters, TodoPriority, TodoStatus } from '@/types/productivity'

const route = useRoute()
const router = useRouter()

const view = ref<'list' | 'board'>(route.query.view === 'board' ? 'board' : 'list')
const search = ref('')
const q = refDebounced(search, 300)
const priority = ref<TodoPriority | null>(null)
const tag = ref<string | null>(null)

const filters = computed<TodoFilters>(() => ({
  q: q.value.trim() || undefined,
  priority: priority.value ?? undefined,
  tag: tag.value ?? undefined,
}))
const todosQuery = useTodosQuery(filters)
const tagsQuery = useTodoTagsQuery()
const todos = computed(() => todosQuery.data.value ?? [])
const groups = computed(() => groupTodos(todos.value))
const openCount = computed(() => todos.value.filter((t) => t.status !== 'done').length)

usePageHeader('To-do', () => `${openCount.value} belum selesai`)

const createMut = useCreateTodoMutation()
const updateMut = useUpdateTodoMutation()
const reorderMut = useReorderTodosMutation()

const newTitle = ref('')
const newDue = ref<Date | null>(null)
// Judul kosong tetap boleh: to-do dibuat sebagai "To-do baru" lalu langsung dibuka di drawer.
async function quickAdd() {
  const typed = newTitle.value.trim()
  const todo = await createMut.mutateAsync({ title: typed || 'To-do baru', due_date: newDue.value ? toApiDate(newDue.value) : null })
  newTitle.value = ''
  newDue.value = null
  if (!typed) openTodo(todo)
}

const deleteMut = useDeleteTodoMutation()
const ask = useAppConfirm()
async function remove(t: Todo) {
  const ok = await ask({ header: 'Hapus to-do?', message: `${t.title} akan dihapus permanen.`, acceptLabel: 'Hapus', danger: true })
  if (ok) await deleteMut.mutateAsync(t.id)
}

function toggle(t: Todo, done: boolean) {
  void updateMut.mutateAsync({ id: t.id, body: { status: done ? 'done' : 'todo' } })
}

function move(status: TodoStatus, ids: string[]) {
  void reorderMut.mutateAsync({ status, ids })
}

const openId = computed(() => (typeof route.query.open === 'string' ? route.query.open : null))
function openTodo(t: Todo) {
  void router.replace({ query: { ...route.query, open: t.id } })
}
function closeTodo() {
  const { open: _open, ...rest } = route.query
  void router.replace({ query: rest })
}

const priorityOptions = TODO_PRIORITIES.filter((p) => p.value !== 'none')
const tagOptions = computed(() => (tagsQuery.data.value ?? []).map((t) => ({ label: `#${t}`, value: t })))
const hasFilter = computed(() => !!(filters.value.q || filters.value.priority || filters.value.tag))
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <Tabs :value="view" @update:value="view = $event as 'list' | 'board'">
        <TabList>
          <Tab value="list">List</Tab>
          <Tab value="board">Board</Tab>
        </TabList>
      </Tabs>
      <div class="flex flex-wrap items-center gap-2">
        <IconField>
          <InputIcon><PhMagnifyingGlass class="size-4" aria-hidden="true" /></InputIcon>
          <InputText v-model="search" placeholder="Cari to-do…" aria-label="Cari to-do" />
        </IconField>
        <Select v-model="priority" :options="priorityOptions" option-label="label" option-value="value" placeholder="Prioritas" show-clear aria-label="Filter prioritas" class="w-40" />
        <Select v-if="tagOptions.length" v-model="tag" :options="tagOptions" option-label="label" option-value="value" placeholder="Tag" show-clear aria-label="Filter tag" class="w-40" />
      </div>
    </div>

    <Card>
      <template #content>
        <form class="flex flex-wrap items-center gap-2" @submit.prevent="quickAdd">
          <InputText v-model="newTitle" placeholder="Tambah to-do, lalu Enter" aria-label="Judul to-do baru" maxlength="200" class="min-w-0 flex-1 basis-64" />
          <DatePicker v-model="newDue" date-format="d M yy" placeholder="Tenggat" show-icon icon-display="input" show-button-bar aria-label="Tenggat to-do baru" class="w-44" />
          <Button type="submit" label="Tambah" :loading="createMut.isPending.value">
            <template #icon><PhPlus class="size-4" /></template>
          </Button>
        </form>
      </template>
    </Card>

    <QueryErrorState v-if="todosQuery.isError.value" :error="todosQuery.error.value" @retry="todosQuery.refetch()" />

    <TodoBoard v-else-if="view === 'board'" :todos="todos" :loading="todosQuery.isPending.value" @open="openTodo" @move="move" />

    <template v-else>
      <div v-if="todosQuery.isPending.value" class="flex flex-col gap-2">
        <Skeleton v-for="i in 5" :key="i" class="h-12" />
      </div>
      <EmptyState
        v-else-if="!todos.length"
        :icon="PhListChecks"
        :title="hasFilter ? 'Tidak ada to-do untuk filter ini' : 'Belum ada to-do'"
        :description="hasFilter ? 'Coba ubah kata kunci atau filter.' : 'Tulis pekerjaan di kolom di atas. Beri tenggat agar muncul di Kalender.'"
      />
      <section v-for="g in groups" v-else :key="g.key" class="flex flex-col gap-1">
        <h2 :class="['px-2 text-label', g.key === 'overdue' ? 'text-expense' : 'text-secondary']">
          {{ TODO_GROUP_LABELS[g.key] }} <span class="text-tertiary">· {{ g.items.length }}</span>
        </h2>
        <Card>
          <template #content>
            <div class="flex flex-col">
              <TodoRow v-for="t in g.items" :key="t.id" :todo="t" @toggle="toggle(t, $event)" @open="openTodo(t)" @remove="remove(t)" />
            </div>
          </template>
        </Card>
      </section>
    </template>

    <TodoDrawer :todo-id="openId" @close="closeTodo" />
  </div>
</template>
