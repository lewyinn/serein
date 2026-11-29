import { useConfirm } from 'primevue/useconfirm'

export interface AppConfirmOptions {
  header: string
  message: string
  acceptLabel?: string
  rejectLabel?: string
  danger?: boolean
}

export function useAppConfirm() {
  const confirm = useConfirm()

  return function ask(options: AppConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => {
      confirm.require({
        header: options.header,
        message: options.message,
        acceptProps: {
          label: options.acceptLabel ?? 'Ya, lanjutkan',
          severity: options.danger ? 'danger' : undefined,
        },
        rejectProps: {
          label: options.rejectLabel ?? 'Batal',
          severity: 'secondary',
          outlined: true,
        },
        accept: () => resolve(true),
        reject: () => resolve(false),
        onHide: () => resolve(false),
      })
    })
  }
}
