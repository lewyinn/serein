import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

/*
 * Preset PrimeVue untuk tema "Laut Senja" (Modern Fintech).
 *
 * Semua warna menunjuk ke token CSS di src/style.css. Token itu ditulis dengan light-dark(),
 * jadi mode terang dan gelap berganti di CSS, tanpa bantuan PrimeVue. Karena itu PrimeVue
 * dikunci ke satu skema (kunci `dark`, diaktifkan class statis `clario-theme` di <html>):
 * skala `surface` di bawah memetakan 0 = teks utama sampai 950 = kanvas, dan nilainya ikut
 * berbalik sendiri saat mode berganti.
 */
const surface = {
  0: 'var(--ink)',
  50: 'var(--ink)',
  100: 'var(--ink-hover)',
  200: 'var(--ink-hover)',
  300: 'var(--text-secondary)',
  400: 'var(--text-tertiary)',
  500: 'var(--neutral-500)',
  600: 'var(--border-strong)',
  700: 'var(--border)',
  800: 'var(--surface-muted)',
  900: 'var(--surface)',
  950: 'var(--canvas)',
}

const pill = '999px'

function tone(color: string, soft: string) {
  return { background: `var(${soft})`, color: `var(${color})` }
}

const ClarioPreset = definePreset(Aura, {
  primitive: {
    borderRadius: {
      none: '0',
      xs: '6px',
      sm: '8px',
      md: '12px',
      lg: '16px',
      xl: '20px',
    },
  },
  semantic: {
    transitionDuration: '0.14s',
    primary: {
      50: 'var(--accent-soft)',
      100: 'var(--accent-soft)',
      200: 'var(--accent-soft)',
      300: 'var(--accent-hover)',
      400: 'var(--accent)',
      500: 'var(--accent)',
      600: 'var(--accent-hover)',
      700: 'var(--accent-ink)',
      800: 'var(--accent-ink)',
      900: 'var(--accent-ink)',
      950: 'var(--accent-ink)',
    },
    focusRing: {
      width: '2px',
      style: 'solid',
      color: 'var(--focus-ring)',
      offset: '2px',
      shadow: 'none',
    },
    formField: {
      paddingX: '0.875rem',
      paddingY: '0.5rem',
      borderRadius: '12px',
      focusRing: {
        width: '2px',
        style: 'solid',
        color: 'var(--focus-ring)',
        offset: '0',
        shadow: 'none',
      },
    },
    content: { borderRadius: '12px' },
    anchorGutter: '0.375rem',
    list: {
      padding: '0.5rem',
      gap: '0.25rem',
      header: { padding: '0.625rem 0.5rem 0.25rem' },
      option: { padding: '0.5625rem 0.75rem', borderRadius: '10px' },
      optionGroup: { padding: '0.5rem 0.75rem', fontWeight: '600' },
    },
    navigation: { item: { borderRadius: '12px', padding: '0.5rem 0.75rem' } },
    overlay: {
      select: { borderRadius: '16px', shadow: 'var(--elevation-md)' },
      popover: { borderRadius: '16px', padding: '1rem', shadow: 'var(--elevation-md)' },
      modal: { borderRadius: '20px', shadow: 'var(--elevation-lg)' },
      navigation: { shadow: 'var(--elevation-md)' },
    },
    colorScheme: {
      dark: {
        surface,
        primary: {
          color: 'var(--accent)',
          contrastColor: 'var(--on-accent)',
          hoverColor: 'var(--accent-hover)',
          activeColor: 'var(--accent-hover)',
        },
        highlight: {
          background: 'var(--accent-soft)',
          focusBackground: 'color-mix(in srgb, var(--accent) 22%, var(--surface))',
          color: 'var(--accent-ink)',
          focusColor: 'var(--accent-ink)',
        },
        mask: { background: 'light-dark(rgb(13 43 49 / 0.45), rgb(0 0 0 / 0.6))', color: 'var(--ink)' },
        formField: {
          background: 'var(--surface)',
          disabledBackground: 'var(--surface-sunken)',
          filledBackground: 'var(--surface-muted)',
          filledHoverBackground: 'var(--surface-muted)',
          filledFocusBackground: 'var(--surface-muted)',
          borderColor: 'var(--border-strong)',
          hoverBorderColor: 'var(--text-tertiary)',
          focusBorderColor: 'var(--accent)',
          invalidBorderColor: 'var(--expense)',
          color: 'var(--ink)',
          disabledColor: 'var(--text-tertiary)',
          placeholderColor: 'var(--text-tertiary)',
          invalidPlaceholderColor: 'var(--expense)',
          floatLabelColor: 'var(--text-tertiary)',
          floatLabelFocusColor: 'var(--accent-ink)',
          floatLabelActiveColor: 'var(--text-secondary)',
          floatLabelInvalidColor: 'var(--expense)',
          iconColor: 'var(--text-tertiary)',
          shadow: 'none',
        },
        text: {
          color: 'var(--ink)',
          hoverColor: 'var(--ink)',
          mutedColor: 'var(--text-secondary)',
          hoverMutedColor: 'var(--ink-hover)',
        },
        content: {
          background: 'var(--surface)',
          hoverBackground: 'var(--surface-muted)',
          borderColor: 'var(--border)',
          color: 'var(--ink)',
          hoverColor: 'var(--ink)',
        },
        overlay: {
          select: { background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' },
          popover: { background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' },
          modal: { background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' },
        },
        list: {
          option: {
            focusBackground: 'var(--surface-muted)',
            selectedBackground: 'var(--accent-soft)',
            selectedFocusBackground: 'color-mix(in srgb, var(--accent) 22%, var(--surface))',
            color: 'var(--ink)',
            focusColor: 'var(--ink)',
            selectedColor: 'var(--accent-ink)',
            selectedFocusColor: 'var(--accent-ink)',
            icon: { color: 'var(--text-tertiary)', focusColor: 'var(--text-secondary)' },
          },
          optionGroup: { background: 'transparent', color: 'var(--text-tertiary)' },
        },
        navigation: {
          item: {
            focusBackground: 'var(--surface-muted)',
            activeBackground: 'var(--surface)',
            color: 'var(--text-secondary)',
            focusColor: 'var(--ink)',
            activeColor: 'var(--ink)',
            icon: {
              color: 'var(--text-tertiary)',
              focusColor: 'var(--ink)',
              activeColor: 'var(--ink)',
            },
          },
          submenuLabel: { background: 'transparent', color: 'var(--text-tertiary)' },
          submenuIcon: {
            color: 'var(--text-tertiary)',
            focusColor: 'var(--ink)',
            activeColor: 'var(--ink)',
          },
        },
      },
    },
  },
  components: {
    button: {
      root: {
        borderRadius: pill,
        paddingX: '1.125rem',
        paddingY: '0.5rem',
        iconOnlyWidth: '2.5rem',
        label: { fontWeight: '700' },
        sm: { fontSize: '0.8125rem', paddingX: '0.875rem', paddingY: '0.375rem', iconOnlyWidth: '2.125rem' },
        lg: { fontSize: '1rem', paddingX: '1.5rem', paddingY: '0.75rem', iconOnlyWidth: '3rem' },
      },
      colorScheme: {
        dark: {
          root: {
            secondary: {
              background: 'var(--surface)',
              hoverBackground: 'var(--surface-muted)',
              activeBackground: 'var(--surface-sunken)',
              borderColor: 'var(--border)',
              hoverBorderColor: 'var(--border-strong)',
              activeBorderColor: 'var(--border-strong)',
              color: 'var(--ink)',
              hoverColor: 'var(--ink)',
              activeColor: 'var(--ink)',
              focusRing: { color: 'var(--focus-ring)', shadow: 'none' },
            },
            warn: {
              background: 'var(--accent-2)',
              hoverBackground: 'color-mix(in srgb, var(--accent-2) 88%, var(--ink))',
              activeBackground: 'color-mix(in srgb, var(--accent-2) 80%, var(--ink))',
              borderColor: 'var(--accent-2)',
              hoverBorderColor: 'var(--accent-2)',
              activeBorderColor: 'var(--accent-2)',
              color: 'var(--on-accent-2)',
              hoverColor: 'var(--on-accent-2)',
              activeColor: 'var(--on-accent-2)',
              focusRing: { color: 'var(--focus-ring)', shadow: 'none' },
            },
            danger: {
              background: 'var(--expense)',
              hoverBackground: 'color-mix(in srgb, var(--expense) 85%, var(--ink))',
              activeBackground: 'color-mix(in srgb, var(--expense) 85%, var(--ink))',
              borderColor: 'var(--expense)',
              hoverBorderColor: 'var(--expense)',
              activeBorderColor: 'var(--expense)',
              color: 'var(--on-ink)',
              hoverColor: 'var(--on-ink)',
              activeColor: 'var(--on-ink)',
              focusRing: { color: 'var(--focus-ring)', shadow: 'none' },
            },
          },
          outlined: {
            secondary: {
              hoverBackground: 'var(--surface-muted)',
              activeBackground: 'var(--surface-sunken)',
              borderColor: 'var(--border-strong)',
              color: 'var(--ink)',
            },
            primary: {
              hoverBackground: 'var(--accent-soft)',
              activeBackground: 'var(--accent-soft)',
              borderColor: 'var(--accent)',
              color: 'var(--accent-ink)',
            },
          },
          text: {
            secondary: {
              hoverBackground: 'var(--surface-muted)',
              activeBackground: 'var(--surface-sunken)',
              color: 'var(--text-secondary)',
            },
            primary: {
              hoverBackground: 'var(--surface-muted)',
              activeBackground: 'var(--surface-sunken)',
              color: 'var(--ink)',
            },
          },
          link: { color: 'var(--accent-ink)', hoverColor: 'var(--accent-hover)', activeColor: 'var(--accent-hover)' },
        },
      },
    },
    card: {
      root: {
        background: 'var(--surface)',
        borderRadius: '16px',
        color: 'var(--ink)',
        shadow: '0 0 0 1px var(--border)',
      },
      body: { padding: '1.25rem', gap: '0.75rem' },
      title: { fontSize: '1.125rem', fontWeight: '700' },
      subtitle: { color: 'var(--text-secondary)' },
    },
    panel: {
      root: { background: 'var(--surface-muted)', borderColor: 'transparent', borderRadius: '16px' },
      header: { background: 'transparent', padding: '1.25rem 1.25rem 0.75rem' },
      content: { padding: '0 1.25rem 1.25rem' },
      title: { fontWeight: '700' },
    },
    tag: {
      root: { fontSize: '0.75rem', fontWeight: '600', padding: '0.1875rem 0.625rem', gap: '0.25rem', borderRadius: pill },
      colorScheme: {
        dark: {
          primary: tone('--scope-personal', '--scope-personal-soft'),
          contrast: tone('--scope-business', '--scope-business-soft'),
          success: tone('--income', '--income-soft'),
          danger: tone('--expense', '--expense-soft'),
          warn: tone('--warning', '--warning-soft'),
          info: tone('--info', '--info-soft'),
          secondary: tone('--transfer', '--transfer-soft'),
        },
      },
    },
    badge: {
      root: { borderRadius: pill, fontWeight: '700', minWidth: '1.25rem', height: '1.25rem', padding: '0 0.375rem' },
      colorScheme: {
        dark: {
          primary: { background: 'var(--accent)', color: 'var(--on-accent)' },
          secondary: { background: 'var(--surface-sunken)', color: 'var(--text-secondary)' },
        },
      },
    },
    datatable: {
      headerCell: {
        background: 'var(--surface)',
        borderColor: 'var(--border)',
        color: 'var(--text-tertiary)',
        padding: '0.75rem 1rem',
      },
      columnTitle: { fontWeight: '600' },
      row: { background: 'var(--surface)', hoverBackground: 'var(--surface-muted)' },
      bodyCell: { borderColor: 'var(--border)', padding: '0.875rem 1rem' },
      header: { background: 'var(--surface)', borderColor: 'var(--border)' },
      footer: { background: 'var(--surface)', borderColor: 'var(--border)' },
      rowToggleButton: { hoverBackground: 'var(--surface-sunken)' },
    },
    paginator: {
      root: { background: 'transparent' },
    },
    dialog: {
      title: { fontSize: '1.125rem', fontWeight: '700' },
    },
    tabs: {
      tablist: { background: 'transparent', borderColor: 'var(--border)' },
      tab: {
        activeBorderColor: 'var(--accent)',
        color: 'var(--text-secondary)',
        hoverColor: 'var(--ink)',
        activeColor: 'var(--ink)',
        padding: '0.75rem 1rem',
        fontWeight: '600',
      },
      tabpanel: { background: 'transparent', padding: '1rem 0 0' },
      activeBar: { height: '3px', bottom: '-1px', background: 'var(--accent)' },
    },
    togglebutton: {
      root: { padding: '0.1875rem', borderRadius: pill, fontWeight: '600' },
      content: { padding: '0.3125rem 0.875rem', borderRadius: pill, checkedShadow: 'var(--elevation-xs)' },
      colorScheme: {
        dark: {
          root: {
            background: 'var(--surface-muted)',
            checkedBackground: 'var(--surface-muted)',
            hoverBackground: 'var(--surface-muted)',
            borderColor: 'var(--surface-muted)',
            color: 'var(--text-secondary)',
            hoverColor: 'var(--ink)',
            checkedColor: 'var(--ink)',
            checkedBorderColor: 'var(--surface-muted)',
          },
          content: { checkedBackground: 'var(--surface)' },
          icon: { color: 'var(--text-secondary)', hoverColor: 'var(--ink)', checkedColor: 'var(--ink)' },
        },
      },
    },
    toggleswitch: {
      colorScheme: {
        dark: {
          root: {
            background: 'var(--surface-sunken)',
            hoverBackground: 'var(--border-strong)',
            checkedBackground: 'var(--accent)',
            checkedHoverBackground: 'var(--accent-hover)',
          },
          handle: {
            background: 'var(--surface)',
            hoverBackground: 'var(--surface)',
            checkedBackground: 'var(--on-accent)',
            checkedHoverBackground: 'var(--on-accent)',
          },
        },
      },
    },
    progressbar: {
      root: { background: 'var(--surface-sunken)', borderRadius: pill, height: '0.5rem' },
      value: { background: 'var(--accent)' },
    },
    skeleton: {
      colorScheme: {
        dark: {
          root: {
            background: 'var(--surface-sunken)',
            animationBackground: 'light-dark(rgb(255 255 255 / 0.45), rgb(255 255 255 / 0.04))',
          },
        },
      },
    },
    tooltip: {
      root: { padding: '0.375rem 0.625rem', borderRadius: '10px', shadow: 'var(--elevation-md)' },
      colorScheme: { dark: { root: { background: 'var(--ink)', color: 'var(--on-ink)' } } },
    },
    toast: {
      root: { width: '22rem', borderRadius: '16px' },
      summary: { fontWeight: '700', fontSize: '0.875rem' },
      detail: { fontWeight: '400', fontSize: '0.8125rem' },
      colorScheme: {
        dark: {
          info: toastTone('--info', '--surface'),
          success: toastTone('--income', '--surface'),
          warn: toastTone('--warning', '--surface'),
          error: toastTone('--expense', '--surface'),
          secondary: toastTone('--transfer', '--surface'),
          contrast: toastTone('--ink', '--surface'),
        },
      },
    },
    message: {
      root: { borderRadius: '12px' },
      text: { fontSize: '0.875rem', fontWeight: '500', sm: { fontSize: '0.8125rem' } },
      colorScheme: {
        dark: {
          info: messageTone('--info', '--info-soft'),
          success: messageTone('--income', '--income-soft'),
          warn: messageTone('--warning', '--warning-soft'),
          error: messageTone('--expense', '--expense-soft'),
          secondary: messageTone('--transfer', '--transfer-soft'),
          contrast: messageTone('--ink', '--surface-muted'),
        },
      },
    },
    menu: {
      root: { borderColor: 'var(--border)' },
    },
    avatar: {
      root: { fontSize: '0.8125rem' },
    },
    password: {
      colorScheme: {
        dark: {
          strength: {
            weakBackground: 'var(--expense)',
            mediumBackground: 'var(--warning)',
            strongBackground: 'var(--income)',
          },
        },
      },
    },
  },
})

function toastTone(color: string, background: string) {
  return {
    background: `var(${background})`,
    borderColor: 'var(--border)',
    color: `var(${color})`,
    detailColor: 'var(--text-secondary)',
    shadow: 'var(--elevation-md)',
    closeButton: { hoverBackground: 'var(--surface-muted)', focusRing: { color: 'var(--focus-ring)', shadow: 'none' } },
  }
}

function messageTone(color: string, soft: string) {
  return {
    background: `var(${soft})`,
    borderColor: 'transparent',
    color: `var(${color})`,
    shadow: 'none',
    closeButton: { hoverBackground: 'var(--surface-muted)', focusRing: { color: 'var(--focus-ring)', shadow: 'none' } },
    outlined: { color: `var(${color})`, borderColor: `var(${color})` },
    simple: { color: `var(${color})` },
  }
}

export const clarioPassThrough = {
  panel: {
    contentWrapper: { class: 'min-w-0' },
  },
}

export default ClarioPreset
