'use client'

import React from "react"

import { CreditCard, Smartphone, Wallet, ArrowLeftRight, MoreHorizontal } from 'lucide-react'
import { formatCurrency } from '@/utils/helpers'
import type { PaymentMethod } from '@/types'
import { PAYMENT_METHOD_LABELS } from '@/types'

interface PaymentSummaryProps {
  expensesByPaymentMethod: Record<PaymentMethod, number>
}

const PAYMENT_ICONS: Record<PaymentMethod, React.ReactNode> = {
  'mercado-pago': <Smartphone className="h-4 w-4" />,
  'visa': <CreditCard className="h-4 w-4" />,
  'efectivo': <Wallet className="h-4 w-4" />,
  'transferencia': <ArrowLeftRight className="h-4 w-4" />,
  'otro': <MoreHorizontal className="h-4 w-4" />
}

// This card sits directly next to ExpenseChart (categories), which owns the
// chart-1..5 categorical palette. Reusing those same hues here for a
// different meaning (payment method) would make the same color mean two
// different things in two adjacent cards. Identity here comes from the icon
// + label (already sufficient - each method has its own icon), so color is
// deliberately kept neutral/sequential instead of categorical.
const NEUTRAL_ICON_BOX = 'bg-secondary text-foreground/70'
// Sequential opacity ramp on a single hue (accent) ordered by rank, not by
// method identity - communicates "biggest to smallest" without implying any
// specific color = specific method.
const BAR_OPACITY_BY_RANK = ['opacity-100', 'opacity-80', 'opacity-60', 'opacity-40', 'opacity-25']

export function PaymentSummary({ expensesByPaymentMethod }: PaymentSummaryProps) {
  const methods = (Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[])
    .filter(m => (expensesByPaymentMethod[m] || 0) > 0)
    .sort((a, b) => (expensesByPaymentMethod[b] || 0) - (expensesByPaymentMethod[a] || 0))
  const total = methods.reduce((sum, m) => sum + (expensesByPaymentMethod[m] || 0), 0)

  if (total === 0) {
    return <p className="text-sm text-muted-foreground">No hay gastos registrados este mes.</p>
  }

  const percent = (m: PaymentMethod) => Math.round(((expensesByPaymentMethod[m] || 0) / total) * 100)

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {methods.map((method) => (
          <div
            key={method}
            className="flex items-center justify-between rounded-lg bg-secondary/30 p-3"
          >
            <div className="flex items-center gap-3">
              <div className={`rounded-lg p-2 ${NEUTRAL_ICON_BOX}`}>
                {PAYMENT_ICONS[method]}
              </div>
              <div>
                <p className="text-sm font-medium">{PAYMENT_METHOD_LABELS[method]}</p>
                <p className="text-xs text-muted-foreground">{percent(method)}% del total</p>
              </div>
            </div>
            <span className="text-sm font-semibold">
              {formatCurrency(expensesByPaymentMethod[method])}
            </span>
          </div>
        ))}
      </div>

      {/* Comparison bar - magnitude only, not per-method identity */}
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">Comparacion</p>
        <div className="flex h-3 overflow-hidden rounded-full bg-secondary">
          {methods.map((method, idx) => (
            <div
              key={method}
              className={`bg-accent transition-all duration-300 ${BAR_OPACITY_BY_RANK[idx] || 'opacity-25'}`}
              style={{ width: `${percent(method)}%` }}
            />
          ))}
        </div>
        <div className="flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
          {methods.map((method) => (
            <span key={method}>{PAYMENT_METHOD_LABELS[method]}: {percent(method)}%</span>
          ))}
        </div>
      </div>
    </div>
  )
}
