export type RRuleFreq = 'daily' | 'weekly' | 'monthly' | 'yearly'
export type Weekday = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU'
export type MonthlyMode = 'day' | 'weekday'

export const WEEKDAYS: Weekday[] = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
export const WORKDAYS: Weekday[] = ['MO', 'TU', 'WE', 'TH', 'FR']

export interface RRuleState {
  freq: RRuleFreq
  interval: number
  weekdays: Weekday[]
  monthlyMode: MonthlyMode
  monthDay: number
  weekOrdinal: number
  weekday: Weekday
  month: number
}

export function defaultRRuleState(): RRuleState {
  return {
    freq: 'monthly',
    interval: 1,
    weekdays: ['MO'],
    monthlyMode: 'day',
    monthDay: 25,
    weekOrdinal: -1,
    weekday: 'FR',
    month: 1,
  }
}

function sortWeekdays(days: Weekday[]): Weekday[] {
  return WEEKDAYS.filter((d) => days.includes(d))
}

export function toRRule(state: RRuleState): string | null {
  const interval = Math.max(1, Math.trunc(state.interval || 1))
  const parts: string[] = []
  switch (state.freq) {
    case 'daily':
      parts.push('FREQ=DAILY', `INTERVAL=${interval}`)
      break
    case 'weekly': {
      const days = sortWeekdays(state.weekdays)
      if (!days.length) return null
      parts.push('FREQ=WEEKLY')
      if (interval > 1) parts.push(`INTERVAL=${interval}`)
      parts.push(`BYDAY=${days.join(',')}`)
      break
    }
    case 'monthly':
      parts.push('FREQ=MONTHLY')
      if (interval > 1) parts.push(`INTERVAL=${interval}`)
      if (state.monthlyMode === 'weekday') parts.push(`BYDAY=${state.weekOrdinal}${state.weekday}`)
      else parts.push(`BYMONTHDAY=${state.monthDay}`)
      break
    case 'yearly':
      parts.push('FREQ=YEARLY')
      if (interval > 1) parts.push(`INTERVAL=${interval}`)
      parts.push(`BYMONTH=${state.month}`, `BYMONTHDAY=${state.monthDay}`)
      break
  }
  return parts.join(';')
}

export function fromRRule(rrule: string): RRuleState | null {
  const body = rrule.trim().replace(/^RRULE:/i, '')
  if (!body) return null
  const map = new Map<string, string>()
  for (const part of body.split(';')) {
    const [key, value] = part.split('=')
    if (key && value !== undefined) map.set(key.toUpperCase(), value.toUpperCase())
  }
  const state = defaultRRuleState()
  state.interval = Number(map.get('INTERVAL') ?? 1) || 1
  const byday = map.get('BYDAY')
  const bymonthday = map.get('BYMONTHDAY')

  switch (map.get('FREQ')) {
    case 'DAILY':
      state.freq = 'daily'
      return state
    case 'WEEKLY': {
      const days = (byday ?? '').split(',').filter((d): d is Weekday => WEEKDAYS.includes(d as Weekday))
      if (!days.length) return null
      state.freq = 'weekly'
      state.weekdays = sortWeekdays(days)
      return state
    }
    case 'MONTHLY': {
      state.freq = 'monthly'
      if (byday) {
        const match = /^(-?[1-4])(MO|TU|WE|TH|FR|SA|SU)$/.exec(byday)
        if (!match) return null
        state.monthlyMode = 'weekday'
        state.weekOrdinal = Number(match[1])
        state.weekday = match[2] as Weekday
        return state
      }
      const day = Number(bymonthday)
      if (!Number.isInteger(day) || day === 0 || day < -1 || day > 31) return null
      state.monthlyMode = 'day'
      state.monthDay = day
      return state
    }
    case 'YEARLY': {
      const month = Number(map.get('BYMONTH'))
      const day = Number(bymonthday)
      if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < -1 || day === 0 || day > 31) return null
      state.freq = 'yearly'
      state.month = month
      state.monthDay = day
      return state
    }
    default:
      return null
  }
}

export function needsLastDayFallback(state: RRuleState): boolean {
  return (state.freq === 'monthly' && state.monthlyMode === 'day') || state.freq === 'yearly'
    ? state.monthDay >= 29
    : false
}

export const WEEKDAY_LABELS: Record<Weekday, { short: string; long: string }> = {
  MO: { short: 'S', long: 'Senin' },
  TU: { short: 'S', long: 'Selasa' },
  WE: { short: 'R', long: 'Rabu' },
  TH: { short: 'K', long: 'Kamis' },
  FR: { short: 'J', long: 'Jumat' },
  SA: { short: 'S', long: 'Sabtu' },
  SU: { short: 'M', long: 'Minggu' },
}
