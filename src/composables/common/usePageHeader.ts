import { onBeforeUnmount, type MaybeRefOrGetter, toValue, watchEffect } from 'vue'

import { useUiStore } from '@/stores/ui'

export function usePageHeader(title: MaybeRefOrGetter<string>, subtitle: MaybeRefOrGetter<string> = '') {
  const ui = useUiStore()
  watchEffect(() => {
    ui.pageTitle = toValue(title)
    ui.pageSubtitle = toValue(subtitle)
  })
  onBeforeUnmount(() => {
    ui.pageTitle = ''
    ui.pageSubtitle = ''
  })
}
