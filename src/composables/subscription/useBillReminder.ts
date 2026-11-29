import { useToast } from 'primevue/usetoast'
import { watch } from 'vue'

import { toApiDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'

import { useDueBillsQuery } from './useSubscriptionQueries'

const STORAGE_KEY = 'clario.bills.remindedOn'

function readReminded(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function markReminded(day: string) {
  try {
    localStorage.setItem(STORAGE_KEY, day)
  } catch {
    /* penyimpanan diblokir: pengingat bisa muncul lagi, tidak masalah */
  }
}

/** Sekali sehari saat app dibuka: toast ringkasan tagihan langganan yang terlambat, jatuh tempo, atau masuk H-N. */
export function useBillReminder() {
  const toast = useToast()
  const dueQuery = useDueBillsQuery()

  watch(
    () => dueQuery.data.value,
    (bills) => {
      if (!bills?.length) return
      const today = toApiDate(new Date())
      if (readReminded() === today) return
      markReminded(today)

      const late = bills.filter((b) => b.status === 'overdue')
      const now = bills.filter((b) => b.status === 'due_today')
      const soon = bills.filter((b) => b.status === 'upcoming')
      const parts = [
        late.length && `${late.length} terlambat`,
        now.length && `${now.length} jatuh tempo hari ini`,
        soon.length && `${soon.length} segera jatuh tempo`,
      ].filter(Boolean)
      const sum = (dir: 'income' | 'expense') => bills.filter((b) => (b.direction ?? 'income') === dir).reduce((s, b) => s + b.amount, 0)
      const collect = sum('income')
      const pay = sum('expense')
      const totals = [collect && `tagih ${formatRupiah(collect)}`, pay && `bayar platform ${formatRupiah(pay)}`].filter(Boolean)
      const summary = collect && pay ? 'Ada tagihan langganan jatuh tempo' : pay ? 'Tagihan platform jatuh tempo' : 'Waktunya menagih klien'
      toast.add({
        severity: late.length ? 'warn' : 'info',
        summary,
        detail: `${parts.join(', ')} · ${totals.join(', ')}. Buka Langganan & Platform untuk menandai lunas.`,
        life: 10000,
      })
    },
    { immediate: true },
  )
}
