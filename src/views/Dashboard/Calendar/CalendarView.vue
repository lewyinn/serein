<script setup lang="ts">
import type { CalendarOptions, DatesSetArg, EventClickArg, EventDropArg } from '@fullcalendar/core'
import idLocale from '@fullcalendar/core/locales/id'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin, { type DateClickArg } from '@fullcalendar/interaction'
import listPlugin from '@fullcalendar/list'
import FullCalendar from '@fullcalendar/vue3'
import { PhCaretLeft, PhCaretRight, PhPlus } from '@phosphor-icons/vue'
import { useStorage } from '@vueuse/core'
import { addDays, addWeeks, format, isSameMonth, isSameYear, isWithinInterval, startOfWeek } from 'date-fns'
import { id as dfLocale } from 'date-fns/locale'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import SelectButton from 'primevue/selectbutton'
import ToggleButton from 'primevue/togglebutton'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import CalendarWeekBoard from '@/components/domain/calendar/CalendarWeekBoard.vue'
import TodoDrawer from '@/components/domain/todo/TodoDrawer.vue'
import TransactionDrawer from '@/components/domain/transaction/TransactionDrawer.vue'
import QueryErrorState from '@/components/shared/QueryErrorState.vue'
import { useCalendarEventsQuery } from '@/composables/calendar/useCalendarQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useCreateTodoMutation, useUpdateTodoMutation } from '@/composables/todo/useTodoMutations'
import { CALENDAR_SOURCES, isEventDone, toFullCalendarEvent } from '@/lib/calendar'
import { formatDate, toApiDate } from '@/lib/dates'
import type { CalendarEvent, CalendarSource } from '@/types/productivity'

const router = useRouter()
const toast = useAppToast()
const { can } = usePermission()

usePageHeader('Kalender', 'Transaksi, jadwal, langganan, invoice, dan to-do dalam satu tampilan')

const availableSources = CALENDAR_SOURCES.filter((s) => !s.permission || can(s.permission))
const enabled = useStorage<CalendarSource[]>('clario.calendar.sources', availableSources.map((s) => s.value))
const activeSources = computed(() => availableSources.map((s) => s.value).filter((v) => enabled.value.includes(v)))
function setSource(source: CalendarSource, on: boolean) {
  enabled.value = on ? [...new Set([...enabled.value, source])] : enabled.value.filter((s) => s !== source)
}

type ViewName = 'week' | 'dayGridMonth' | 'listMonth'
const view = useStorage<ViewName>('clario.calendar.view', 'week')
if (!['week', 'dayGridMonth', 'listMonth'].includes(view.value)) view.value = 'week'
const viewOptions = [
  { label: 'Minggu', value: 'week' },
  { label: 'Bulan', value: 'dayGridMonth' },
  { label: 'Agenda', value: 'listMonth' },
]

// Tanggal acuan bersama: papan minggu memakainya langsung, FullCalendar memakainya saat dipasang.
const anchor = ref(new Date())
const weekDays = computed(() => {
  const start = startOfWeek(anchor.value, { weekStartsOn: 1 })
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
})

const fcRange = ref<{ from: string; to: string } | null>(null)
const fcTitle = ref('')
const range = computed(() => {
  if (view.value !== 'week') return fcRange.value
  const days = weekDays.value
  return { from: toApiDate(days[0]!), to: toApiDate(days[6]!) }
})
const title = computed(() => {
  if (view.value !== 'week') return fcTitle.value
  const first = weekDays.value[0]!
  const last = weekDays.value[6]!
  const left = isSameMonth(first, last) ? 'd' : isSameYear(first, last) ? 'd MMM' : 'd MMM yyyy'
  return `${format(first, left, { locale: dfLocale })} – ${format(last, 'd MMM yyyy', { locale: dfLocale })}`
})

const eventsQuery = useCalendarEventsQuery(range, activeSources)
const rawEvents = computed(() => eventsQuery.data.value ?? [])
const fcEvents = computed(() => rawEvents.value.map(toFullCalendarEvent))
const openCount = computed(() => rawEvents.value.filter((e) => !isEventDone(e)).length)

const calendarRef = ref<InstanceType<typeof FullCalendar> | null>(null)
const api = () => calendarRef.value?.getApi()
// Nilai awal FullCalendar sengaja tidak reaktif: dibaca sekali saat dipasang, sesudahnya lewat API-nya.
let fcInitialView: Exclude<ViewName, 'week'> = view.value === 'week' ? 'dayGridMonth' : view.value
let fcInitialDate = anchor.value
const fcMount = ref(0)
watch(view, (v, prev) => {
  if (v === 'week') return
  if (prev === 'week') {
    fcInitialView = v
    fcInitialDate = anchor.value
    fcMount.value++
  } else {
    api()?.changeView(v)
  }
})

function navigate(step: -1 | 0 | 1) {
  if (view.value === 'week') {
    anchor.value = step === 0 ? new Date() : addWeeks(anchor.value, step)
    return
  }
  if (step === 0) api()?.today()
  else if (step < 0) api()?.prev()
  else api()?.next()
}

function onDatesSet(arg: DatesSetArg) {
  const end = addDays(arg.end, -1)
  fcRange.value = { from: toApiDate(arg.start), to: toApiDate(end) }
  fcTitle.value = arg.view.title
  const today = new Date()
  anchor.value = isWithinInterval(today, { start: arg.view.currentStart, end: arg.view.currentEnd }) ? today : arg.view.currentStart
}

const updateTodo = useUpdateTodoMutation()
const createTodo = useCreateTodoMutation()

async function moveTodo(ev: CalendarEvent, day: Date): Promise<boolean> {
  try {
    await updateTodo.mutateAsync({ id: ev.ref_id, body: { due_date: toApiDate(day) } })
    toast.success('Tenggat dipindah', `${ev.title} · ${formatDate(day)}`)
    return true
  } catch {
    return false
  }
}

async function onEventDrop(arg: EventDropArg) {
  const raw = arg.event.extendedProps.raw as CalendarEvent
  if (raw.source !== 'todo' || !arg.event.start || !(await moveTodo(raw, arg.event.start))) arg.revert()
}

const openTodoId = ref<string | null>(null)
const openTransactionId = ref<string | null>(null)

function openEvent(raw: CalendarEvent) {
  switch (raw.source) {
    case 'todo':
      openTodoId.value = raw.ref_id
      break
    case 'transaction':
      openTransactionId.value = raw.ref_id
      break
    case 'schedule':
      void router.push(`/dashboard/schedules/${raw.ref_id}`)
      break
    case 'invoice':
      void router.push(`/dashboard/invoices/${raw.ref_id}`)
      break
    case 'subscription':
      void router.push({ path: '/dashboard/subscriptions', query: { open: raw.ref_id } })
      break
  }
}

function onEventClick(arg: EventClickArg) {
  arg.jsEvent.preventDefault()
  openEvent(arg.event.extendedProps.raw as CalendarEvent)
}

const quickDate = ref<Date | null>(null)
const quickTitle = ref('')
function startQuickAdd(date: Date) {
  quickDate.value = date
  quickTitle.value = ''
}
async function quickAdd() {
  const t = quickTitle.value.trim()
  if (!t || !quickDate.value) return
  await createTodo.mutateAsync({ title: t, due_date: toApiDate(quickDate.value) })
  quickDate.value = null
}

const options = computed<CalendarOptions>(() => {
  // Dibaca agar opsi dihitung ulang saat FullCalendar dipasang kembali dari papan minggu.
  void fcMount.value
  return {
    plugins: [dayGridPlugin, listPlugin, interactionPlugin],
    initialView: fcInitialView,
    initialDate: fcInitialDate,
    locale: idLocale,
    firstDay: 1,
    headerToolbar: false,
    height: 'auto',
    dayMaxEvents: 3,
    fixedWeekCount: false,
    eventDisplay: 'block',
    eventTimeFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
    events: fcEvents.value,
    datesSet: onDatesSet,
    eventDrop: onEventDrop,
    eventClick: onEventClick,
    dateClick: (arg: DateClickArg) => startQuickAdd(arg.date),
    noEventsText: 'Tidak ada item di rentang ini',
  }
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <Card>
      <template #content>
        <div class="flex flex-col gap-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex min-w-0 flex-col">
              <h2 class="text-h1 capitalize">{{ title }}</h2>
              <p class="text-caption text-tertiary">
                {{ eventsQuery.isPending.value ? 'Memuat…' : `${openCount} item belum selesai di rentang ini` }}
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="flex items-center gap-1">
                <Button text rounded severity="secondary" aria-label="Sebelumnya" @click="navigate(-1)">
                  <template #icon><PhCaretLeft class="size-4" /></template>
                </Button>
                <Button label="Hari ini" severity="secondary" outlined size="small" @click="navigate(0)" />
                <Button text rounded severity="secondary" aria-label="Berikutnya" @click="navigate(1)">
                  <template #icon><PhCaretRight class="size-4" /></template>
                </Button>
              </div>
              <SelectButton
                v-model="view"
                :options="viewOptions"
                option-label="label"
                option-value="value"
                :allow-empty="false"
                size="small"
                aria-label="Tampilan kalender"
              />
              <Button label="To-do" size="small" @click="startQuickAdd(new Date())">
                <template #icon><PhPlus class="size-4" /></template>
              </Button>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 border-t border-border pt-3" role="group" aria-label="Sumber yang ditampilkan">
            <span class="text-caption text-tertiary">Tampilkan</span>
            <ToggleButton
              v-for="s in availableSources"
              :key="s.value"
              :model-value="enabled.includes(s.value)"
              :on-label="s.label"
              :off-label="s.label"
              size="small"
              @update:model-value="setSource(s.value, $event)"
            >
              <template #icon>
                <span :class="['size-2 rounded-full', `cal-dot-${s.value}`, !enabled.includes(s.value) && 'opacity-40']" aria-hidden="true" />
              </template>
            </ToggleButton>
          </div>
        </div>
      </template>
    </Card>

    <QueryErrorState v-if="eventsQuery.isError.value" :error="eventsQuery.error.value" @retry="eventsQuery.refetch()" />

    <CalendarWeekBoard
      v-if="view === 'week'"
      :days="weekDays"
      :events="rawEvents"
      :loading="eventsQuery.isPending.value"
      @open="openEvent"
      @add="startQuickAdd"
      @move="moveTodo"
    />
    <Card v-else>
      <template #content>
        <div class="clario-calendar">
          <FullCalendar ref="calendarRef" :options="options" />
        </div>
      </template>
    </Card>
    <p class="text-caption text-tertiary">Seret to-do ke hari lain untuk memindah tenggat. Klik item untuk membuka detailnya.</p>

    <Dialog :visible="!!quickDate" modal dismissable-mask header="To-do baru" class="w-full max-w-md" @update:visible="!$event && (quickDate = null)">
      <form class="flex flex-col gap-2" @submit.prevent="quickAdd">
        <label for="cal-quick-title" class="text-label text-secondary">Tenggat {{ quickDate ? formatDate(quickDate) : '' }}</label>
        <InputText id="cal-quick-title" v-model="quickTitle" autofocus maxlength="200" placeholder="Apa yang perlu dikerjakan?" />
      </form>
      <template #footer>
        <Button label="Batal" severity="secondary" outlined @click="quickDate = null" />
        <Button label="Tambah" :loading="createTodo.isPending.value" :disabled="!quickTitle.trim()" @click="quickAdd" />
      </template>
    </Dialog>

    <TodoDrawer :todo-id="openTodoId" @close="openTodoId = null" />
    <TransactionDrawer :transaction-id="openTransactionId" @close="openTransactionId = null" />
  </div>
</template>
