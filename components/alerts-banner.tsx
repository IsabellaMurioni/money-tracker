'use client'

import { AlertTriangle, Clock } from 'lucide-react'
import type { MonthlyIncomeInstance, DebtInstallment } from '@/types'
import { formatCurrency } from '@/utils/helpers'
import { cn } from '@/lib/utils'

interface AlertsBannerProps {
  pendingIncomeThisMonth: MonthlyIncomeInstance[]
  overdueIncomeInstances: MonthlyIncomeInstance[]
  overdueInstallments: DebtInstallment[]
  upcomingInstallments: DebtInstallment[]
}

// A single, calm, contextual alert box - not a wall of toasts. Only shows
// up when there is actually something to act on.
export function AlertsBanner({
  pendingIncomeThisMonth,
  overdueIncomeInstances,
  overdueInstallments,
  upcomingInstallments
}: AlertsBannerProps) {
  const pendingCount = pendingIncomeThisMonth.length
  const pendingTotal = pendingIncomeThisMonth.reduce((s, i) => s + i.expectedAmount, 0)
  const overdueIncomeCount = overdueIncomeInstances.length
  const overdueIncomeTotal = overdueIncomeInstances.reduce((s, i) => s + i.expectedAmount, 0)
  const overdueDebtCount = overdueInstallments.length
  const overdueDebtTotal = overdueInstallments.reduce((s, i) => s + (i.amount - (i.paidAmount ?? 0)), 0)
  const upcomingDebtCount = upcomingInstallments.length

  const hasNothing = pendingCount === 0 && overdueIncomeCount === 0 && overdueDebtCount === 0 && upcomingDebtCount === 0
  if (hasNothing) return null

  const hasUrgent = overdueIncomeCount > 0 || overdueDebtCount > 0

  return (
    <div className={cn(
      'mb-6 rounded-xl border p-4 sm:p-5',
      hasUrgent ? 'border-destructive/40 bg-destructive/5' : 'border-warning/40 bg-warning/5'
    )}>
      <div className="flex items-start gap-3">
        <div className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
          hasUrgent ? 'bg-destructive/20 text-destructive' : 'bg-warning/20 text-warning'
        )}>
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          {overdueIncomeCount > 0 && (
            <p className="text-sm">
              <span className="font-semibold text-destructive">
                Tenes {overdueIncomeCount} {overdueIncomeCount === 1 ? 'ingreso vencido' : 'ingresos vencidos'}
              </span>{' '}
              <span className="text-muted-foreground">— {formatCurrency(overdueIncomeTotal)} sin cobrar</span>
            </p>
          )}
          {pendingCount > 0 && (
            <p className="text-sm">
              <span className="font-medium">
                Tenes {pendingCount} {pendingCount === 1 ? 'ingreso pendiente' : 'ingresos pendientes'} este mes
              </span>{' '}
              <span className="text-muted-foreground">— te falta cobrar {formatCurrency(pendingTotal)}</span>
            </p>
          )}
          {overdueDebtCount > 0 && (
            <p className="text-sm">
              <span className="font-semibold text-destructive">
                Tenes {overdueDebtCount} {overdueDebtCount === 1 ? 'cuota vencida' : 'cuotas vencidas'}
              </span>{' '}
              <span className="text-muted-foreground">— {formatCurrency(overdueDebtTotal)} de deuda</span>
            </p>
          )}
          {upcomingDebtCount > 0 && (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              Tenes {upcomingDebtCount} {upcomingDebtCount === 1 ? 'cuota proxima' : 'cuotas proximas'} a vencer
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
