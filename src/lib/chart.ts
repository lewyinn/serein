import { colorSchemeVersion } from './color-scheme'

type Options = Record<string, unknown>

let probe: HTMLElement | null = null

/**
 * Nilai warna sebuah token CSS dalam bentuk yang bisa dipakai canvas, mis. `rgb(15, 74, 84)`.
 * Token ditulis dengan light-dark(), jadi nilainya harus diselesaikan browser lewat elemen
 * penguji, bukan dibaca mentah. Membaca colorSchemeVersion membuat computed yang memanggil
 * fungsi ini dihitung ulang saat tema berganti.
 */
export function cssVar(name: string): string {
  if (typeof document === 'undefined') return ''
  void colorSchemeVersion.value
  if (!probe) {
    probe = document.createElement('span')
    probe.hidden = true
    document.documentElement.appendChild(probe)
  }
  probe.style.color = `var(${name})`
  return getComputedStyle(probe).color
}

export const CATEGORICAL_SLOTS = 6

export function chartPalette(): string[] {
  return Array.from({ length: CATEGORICAL_SLOTS }, (_, i) => cssVar(`--chart-${i + 1}`))
}

export function chartOtherColor(): string {
  return cssVar('--chart-other')
}

/**
 * Warna yang bisa dipilih pengguna untuk akun, bisnis, dan kategori. Nilainya disimpan ke
 * database, jadi berupa hex tetap yang terbaca di mode terang maupun gelap, bukan token tema.
 */
export function entityColors(): string[] {
  return ['#e1642d', '#209993', '#b18d2a', '#4b7cba', '#c1587d', '#659e41']
}

/** Menambahkan alpha ke warna hex (`#rrggbb`, `#rgb`) atau `rgb(r, g, b)`. Bentuk lain dikembalikan apa adanya. */
export function withAlpha(color: string, alpha: number): string {
  const rgb = color.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i)
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`
  const hex = color.replace('#', '')
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex
  if (!/^[0-9a-f]{6}$/i.test(full)) return color
  const n = Number.parseInt(full, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function mergeOptions<T extends Options>(base: T, override: Options = {}): T {
  const result: Options = { ...base }
  for (const [key, value] of Object.entries(override)) {
    result[key] = isObject(value) && isObject(result[key]) ? mergeOptions(result[key] as Options, value) : value
  }
  return result as T
}

export function baseChartOptions(override?: Options): Options {
  const tertiary = cssVar('--text-tertiary')
  const border = cssVar('--border')
  const font = { family: "'Plus Jakarta Sans Variable', sans-serif", size: 12, weight: 500 }
  return mergeOptions(
    {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false, labels: { color: cssVar('--text-secondary'), font, usePointStyle: true } },
        tooltip: {
          backgroundColor: cssVar('--ink'),
          borderWidth: 0,
          titleColor: cssVar('--on-ink'),
          bodyColor: cssVar('--on-ink'),
          titleFont: { ...font, weight: 600 },
          bodyFont: font,
          padding: 10,
          cornerRadius: 10,
          boxPadding: 4,
          usePointStyle: true,
        },
      },
      scales: {
        x: { grid: { color: border, drawTicks: false }, border: { display: false }, ticks: { color: tertiary, font, padding: 8 } },
        y: { grid: { color: border, drawTicks: false }, border: { display: false }, ticks: { color: tertiary, font, padding: 8 } },
      },
    },
    override,
  )
}

export function sparklineOptions(): Options {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
    scales: { x: { display: false }, y: { display: false } },
    elements: { point: { radius: 0 }, line: { borderWidth: 2, tension: 0.35 } },
  }
}
