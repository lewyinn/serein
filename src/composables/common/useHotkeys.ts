import { useEventListener } from '@vueuse/core'

export type HotkeyMap = Record<string, (event: KeyboardEvent) => void>

const SEQUENCE_TIMEOUT_MS = 1000

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

function comboOf(event: KeyboardEvent): string {
  const key = event.key.toLowerCase()
  const parts: string[] = []
  if (event.ctrlKey || event.metaKey) parts.push('ctrl')
  if (event.altKey) parts.push('alt')
  parts.push(key)
  return parts.join('+')
}

export function useHotkeys(map: HotkeyMap) {
  let pending: string | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    const combo = comboOf(event)
    const withCtrl = combo.startsWith('ctrl+') || combo.startsWith('alt+')
    if (!withCtrl && isTypingTarget(event.target)) return

    if (pending) {
      const sequence = `${pending} ${combo}`
      pending = null
      clearTimeout(timer)
      const handler = map[sequence]
      if (handler) {
        event.preventDefault()
        handler(event)
        return
      }
    }

    const isSequenceStart = Object.keys(map).some((k) => k.startsWith(`${combo} `))
    if (isSequenceStart) {
      pending = combo
      timer = setTimeout(() => (pending = null), SEQUENCE_TIMEOUT_MS)
      return
    }

    const handler = map[combo] ?? (event.key === '?' ? map['?'] : undefined)
    if (handler) {
      event.preventDefault()
      handler(event)
    }
  })
}
