import { PhBank, PhCreditCard, PhDeviceMobile, PhMoney, PhWallet } from '@phosphor-icons/vue'
import type { Component } from 'vue'

import type { AccountType } from '@/types/account'

export const ACCOUNT_TYPES: Array<{ label: string; value: AccountType; icon: Component }> = [
  { label: 'Rekening bank', value: 'bank', icon: PhBank },
  { label: 'Cash', value: 'cash', icon: PhMoney },
  { label: 'E-wallet', value: 'ewallet', icon: PhDeviceMobile },
  { label: 'Kartu kredit', value: 'credit_card', icon: PhCreditCard },
  { label: 'Lainnya', value: 'other', icon: PhWallet },
]

export function accountTypeMeta(type: AccountType | string | null | undefined) {
  return ACCOUNT_TYPES.find((t) => t.value === type) ?? ACCOUNT_TYPES[ACCOUNT_TYPES.length - 1]!
}

export function balanceLabel(type: AccountType, balance: number): { label: string; amount: number } {
  if (type === 'credit_card') return { label: 'Tagihan', amount: Math.abs(Math.min(balance, 0)) }
  return { label: 'Saldo', amount: balance }
}
