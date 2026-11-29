import { ref } from 'vue'

/*
 * Pilihan tema Serein: 'system' (ikut perangkat), 'light', atau 'dark'.
 *
 * Sumber kebenarannya adalah <meta name="color-scheme"> di index.html. style.css memetakan isi
 * meta itu ke properti CSS color-scheme, dan semua token warna memakai light-dark(), jadi
 * modul ini hanya perlu mengubah meta dan menyimpan pilihan.
 */
export type ColorSchemePreference = 'system' | 'light' | 'dark'
export type ResolvedColorScheme = 'light' | 'dark'

const STORAGE_KEY = 'clario_color_scheme'

/** Naik setiap kali tema yang tampil berubah. Dibaca cssVar() supaya warna chart ikut dihitung ulang. */
export const colorSchemeVersion = ref(0)

function meta(): HTMLMetaElement | null {
  return typeof document === 'undefined' ? null : document.querySelector('meta[name="color-scheme"]')
}

export function readPreference(): ColorSchemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch {
    return 'system'
  }
}

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function resolveScheme(preference: ColorSchemePreference): ResolvedColorScheme {
  if (preference === 'system') return systemPrefersDark() ? 'dark' : 'light'
  return preference
}

/** Menulis pilihan ke meta (dan localStorage bila persist), lalu memberi tahu pembaca warna. */
export function applyPreference(preference: ColorSchemePreference, persist = true): void {
  const el = meta()
  if (el) el.content = preference === 'system' ? 'light dark' : preference
  if (persist) {
    try {
      if (preference === 'system') localStorage.removeItem(STORAGE_KEY)
      else localStorage.setItem(STORAGE_KEY, preference)
    } catch {
      // Penyimpanan diblokir: tema tetap berlaku untuk sesi ini.
    }
  }
  colorSchemeVersion.value++
}

export { STORAGE_KEY as COLOR_SCHEME_STORAGE_KEY }
