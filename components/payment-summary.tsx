'use client'

import React from "react"

import { CreditCard, Smartphone } from 'lucide-react'
import { formatCurrency } from '@/utils/helpers'
import type { PaymentMethod } from '@/types'
import { PAYMENT_METHOD_LABELS } from '@/types'

interface PaymentSummaryProps {
  expensesByPaymentMethod: Record<PaymentMethod, number>
}

const PAYMENT_ICONS: Record<PaymentMethod, React.ReactNode> = {
  'mercado-pago': <Smartphone className="h-4 w-4" />,
  'visa': <CreditCard className="h-4 w-4" />
}

const PAYMENT_COLORS: Record<PaymentMethod, string> = {
  'mercado-pago': 'bg-chart-2/20 text-chart-2',
  'visa': 'bg-chart-1/20 text-chart-1'
}

export function PaymentSummary({ expensesByPaymentMethod }: PaymentSummaryProps) {
  const total = expensesByPaymentMethod['mercado-pago'] + expensesByPaymentMethod['visa']
  
  const mercadoPagoPercent = total > 0 
    ? Math.round((expensesByPaymentMethod['mercado-pago'] / total) * 100) 
    : 0
  const visaPercent = total > 0 
    ? Math.round((expensesByPaymentMethod['visa'] / total) * 100) 
    : 0

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
          <div
            key={method}
            className="flex items-center justify-between rounded-lg bg-secondary/30 p-3"
          >
            <div className="flex items-center gap-3">
              <div className={`rounded-lg p-2 ${PAYMENT_COLORS[method]}`}>
                {PAYMENT_ICONS[method]}
              </div>
              <div>
                <p className="text-sm font-medium">{PAYMENT_METHOD_LABELS[method]}</p>
                <p className="text-xs text-muted-foreground">
                  {method === 'mercado-pago' ? mercadoPagoPercent : visaPercent}% del total
                </p>
              </div>
            </div>
            <span className="text-sm font-semibold">
              {formatCurrency(expensesByPaymentMethod[method])}
            </span>
          </div>
        ))}
      </div>

      {/* Comparison bar */}
      {total > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Comparacion</p>
          <div className="flex h-3 overflow-hidden rounded-full bg-secondary">
            <div 
              className="bg-chart-2 transition-all duration-300"
              style={{ width: `${mercadoPagoPercent}%` }}
            />
            <div 
              className="bg-chart-1 transition-all duration-300"
              style={{ width: `${visaPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>MP: {mercadoPagoPercent}%</span>
            <span>Visa: {visaPercent}%</span>
          </div>
        </div>
      )}
    </div>
  )
}
