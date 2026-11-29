import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { calendarService } from '@/services/productivity.service'
import { useAuthStore } from '@/stores/auth'
import type { DateString } from '@/types/common'
import type { CalendarSource } from '@/types/productivity'

export const calendarKeys = {
  all: ['calendar'] as const,
  range: (from: DateString, to: DateString, sources: CalendarSource[]) => [...calendarKeys.all, from, to, [...sources].sort()] as const,
}

export function useCalendarEventsQuery(range: MaybeRefOrGetter<{ from: DateString; to: DateString } | null>, sources: MaybeRefOrGetter<CalendarSource[]>) {
  const auth = useAuthStore()
  const r = computed(() => toValue(range))
  const s = computed(() => toValue(sources))
  return useQuery({
    queryKey: computed(() => calendarKeys.range(r.value?.from ?? '', r.value?.to ?? '', s.value)),
    queryFn: () => calendarService.events(r.value!.from, r.value!.to, s.value),
    enabled: computed(() => auth.isAuthenticated && !!r.value && s.value.length > 0),
    placeholderData: keepPreviousData,
  })
}
