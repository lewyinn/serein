import { createSharedComposable, useEventListener, useMediaQuery } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

import {
  COLOR_SCHEME_STORAGE_KEY,
  applyPreference,
  colorSchemeVersion,
  readPreference,
  type ColorSchemePreference,
  type ResolvedColorScheme,
} from '@/lib/color-scheme'

/**
 * Tema aplikasi. `preference` adalah pilihan pengguna (system/light/dark); `resolved` adalah
 * tema yang sedang tampil. Dipakai bersama oleh tombol di header dan halaman Pengaturan.
 */
export const useColorScheme = createSharedComposable(() => {
  const preference = ref<ColorSchemePreference>(readPreference())
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')

  const resolved = computed<ResolvedColorScheme>(() => {
    if (preference.value === 'system') return systemDark.value ? 'dark' : 'light'
    return preference.value
  })

  function setPreference(next: ColorSchemePreference) {
    preference.value = next
    applyPreference(next)
  }

  /**
   * Tombol dua keadaan: pindah ke kebalikan dari yang sedang tampil. Bila hasilnya sama dengan
   * tema sistem, pilihan dihapus supaya aplikasi kembali mengikuti sistem.
   */
  function toggle() {
    const target: ResolvedColorScheme = resolved.value === 'dark' ? 'light' : 'dark'
    const system: ResolvedColorScheme = systemDark.value ? 'dark' : 'light'
    setPreference(target === system ? 'system' : target)
  }

  // Tema sistem berubah saat mengikuti sistem: warna chart perlu dihitung ulang.
  watch(systemDark, () => {
    if (preference.value === 'system') colorSchemeVersion.value++
  })

  // Pilihan diubah dari tab lain.
  useEventListener(window, 'storage', (event: StorageEvent) => {
    if (event.key !== COLOR_SCHEME_STORAGE_KEY) return
    preference.value = readPreference()
    applyPreference(preference.value, false)
  })

  return { preference, resolved, setPreference, toggle }
})
