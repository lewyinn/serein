import {
  PhBriefcase,
  PhCheckCircle,
  PhClock,
  PhMinus,
  PhNotePencil,
  PhPaperPlaneTilt,
  PhProhibit,
  PhTrendDown,
  PhTrendUp,
  PhUser,
  PhWarning,
} from '@phosphor-icons/vue'
import type { Component } from 'vue'

import { formatPercent, MINUS } from './money'

export type TagSeverity = 'success' | 'danger' | 'warn' | 'info' | 'secondary' | 'contrast' | undefined

export interface TagSpec {
  severity: TagSeverity
  label: string
  icon?: Component
}

const UNKNOWN: TagSpec = { severity: 'secondary', label: '—' }

export type InvoiceStatus = 'draft' | 'sent' | 'partially_paid' | 'paid' | 'overdue' | 'void'

const INVOICE: Record<InvoiceStatus, TagSpec> = {
  draft: { severity: 'secondary', label: 'Draft', icon: PhNotePencil },
  sent: { severity: 'info', label: 'Terkirim', icon: PhPaperPlaneTilt },
  partially_paid: { severity: 'warn', label: 'Sebagian', icon: PhClock },
  paid: { severity: 'success', label: 'Lunas', icon: PhCheckCircle },
  overdue: { severity: 'danger', label: 'Jatuh tempo', icon: PhWarning },
  void: { severity: 'secondary', label: 'Void', icon: PhProhibit },
}

export function invoiceStatusTag(status: string | null | undefined): TagSpec {
  return INVOICE[status as InvoiceStatus] ?? UNKNOWN
}

export const OVERDUE_TAG: TagSpec = { severity: 'danger', label: 'Lewat jatuh tempo', icon: PhWarning }

export function scopeTag(scope: string | null | undefined): TagSpec {
  if (scope === 'personal') return { severity: undefined, label: 'Personal', icon: PhUser }
  if (scope === 'business') return { severity: 'contrast', label: 'Bisnis', icon: PhBriefcase }
  return UNKNOWN
}

export function transactionKindTag(kind: string | null | undefined): TagSpec {
  if (kind === 'income') return { severity: 'success', label: 'Pemasukan', icon: PhTrendUp }
  if (kind === 'expense') return { severity: 'danger', label: 'Pengeluaran', icon: PhTrendDown }
  if (kind === 'transfer') return { severity: 'secondary', label: 'Transfer', icon: PhMinus }
  return UNKNOWN
}

export function transactionStatusTag(status: string | null | undefined): TagSpec {
  if (status === 'posted') return { severity: 'success', label: 'Tercatat', icon: PhCheckCircle }
  if (status === 'pending') return { severity: 'warn', label: 'Menunggu', icon: PhClock }
  if (status === 'skipped') return { severity: 'secondary', label: 'Dilewati', icon: PhProhibit }
  return UNKNOWN
}

export function deltaTag(pct: number | null | undefined, options: { inverse?: boolean } = {}): TagSpec {
  if (pct === null || pct === undefined || Number.isNaN(pct)) return { severity: 'secondary', label: '—' }
  if (Math.abs(pct) < 0.05) return { severity: 'secondary', label: '0%', icon: PhMinus }
  const up = pct > 0
  const good = options.inverse ? !up : up
  const label = `${up ? '+' : MINUS}${formatPercent(Math.abs(pct))}`
  return { severity: good ? 'success' : 'danger', label, icon: up ? PhTrendUp : PhTrendDown }
}
