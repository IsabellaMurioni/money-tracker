'use client'

import { Check, Circle, AlertTriangle, Wallet } from 'lucide-react'
import type { MonthlyIncomeInstance } from '@/types'
import type { MarkReceivedInput } from '@/services/storage'
import { formatCurrency, formatDate, isDateOverdue } from '@/utils/helpers'
import { cn } from '@/lib/utils'

interface MonthlyIncomeOverviewProps {
  monthIncomeInstances: MonthlyIncomeInstance[]
  onMarkReceived: (id: string, input?: MarkReceivedInput) => void
}

function IncomeCard({ instance, onMarkReceived, delayMs }: {
  instance: MonthlyIncomeInstance
  onMarkReceived: (id: string, input?: MarkReceivedInput) => void
  delayMs: number
}) {
  const isReceived = instance.status === 'received'
  const overdue = !isReceived && isDateOverdue(instance.expectedDate)

  return (
    <div
      className="animate-fade-in group relative overflow-hidden rounded-2xl border border-border bg-card/60 p-5 transition-all duration-base hover:-translate-y-0.5 hover:border-purple/30 hover:shadow-glow-purple-sm"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      {/* Restrained brand glow - a faint wash, not a colored card. Slightly
          stronger on hover as the one piece of "elevation" feedback. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05] transition-opacity duration-base group-hover:opacity-[0.09]"
        style={{ background: 'var(--gradient-surface-violet)' }}
      />
      <div className="relative">
        <p className="text-label truncate">{instance.name}</p>
        <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight">
          {formatCurrency(isReceived ? (instance.receivedAmount ?? instance.expectedAmount) : instance.expectedAmount)}
        </p>

        {/* Status: icon + text + a restrained color - never color alone, and
            never an aggressively red card even when overdue (item 8) - the
            overdue fact is a small secondary line, not the card's dominant
            treatment. key={instance.status} gives a quick fade when it
            flips from "A cobrar" to "Cobrado". */}
        <div key={instance.status} className="animate-fade-in mt-3">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 text-sm font-semibold',
              isReceived ? 'text-success' : 'text-warning'
            )}
          >
            {isReceived ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3 w-3" />}
            {isReceived ? 'Cobrado' : 'A cobrar'}
          </span>
          {isReceived && instance.receivedDate && (
            <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(instance.receivedDate)}</p>
          )}
          {overdue && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-destructive/90">
              <AlertTriangle className="h-3 w-3" />
              Vencio el {formatDate(instance.expectedDate)}
            </p>
          )}
        </div>

        {!isReceived && (
          <button
            type="button"
            onClick={() => onMarkReceived(instance.id)}
            aria-label={`Marcar ${instance.name} como cobrado`}
            className="press-scale mt-4 flex h-9 w-full items-center justify-center rounded-full border border-purple/30 bg-purple/10 text-xs font-medium text-purple-light transition-colors duration-base hover:bg-purple/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Marcar cobrado
          </button>
        )}
      </div>
    </div>
  )
}

// Balance's "INGRESOS FIJOS" area - priority #3 in the reading order (month,
// balance, then what income is expected). Deliberately narrower in scope
// than the full Ingresos section (components/fixed-income-cards.tsx): only
// recurring/fixed income (never one-off "extra" income - that stays
// exclusive to the Ingresos section), shown as individual financial cards
// rather than a list/table, per the explicit "these are one of the most
// important features" direction. "Marcar cobrado" reuses the exact existing
// handler - no new business logic, just a faster path to an existing action.
export function MonthlyIncomeOverview({ monthIncomeInstances, onMarkReceived }: MonthlyIncomeOverviewProps) {
  const fixed = monthIncomeInstances.filter((i) => i.recurringIncomeId)
  const expected = fixed.reduce((s, i) => s + i.expectedAmount, 0)
  const received = fixed
    .filter((i) => i.status === 'received')
    .reduce((s, i) => s + (i.receivedAmount ?? i.expectedAmount), 0)
  const pending = expected - received

  if (fixed.length === 0) {
    return (
      <section aria-labelledby="balance-income-heading">
        <h2 id="balance-income-heading" className="text-label">Ingresos fijos</h2>
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Wallet className="h-4 w-4 text-muted-foreground/50" />
          No tenes ingresos fijos configurados para este mes.
        </p>
      </section>
    )
  }

  return (
    <section aria-labelledby="balance-income-heading">
      {/* Summary - secondary hierarchy on purpose: small label, one modest
          line of numbers. The four cards below carry the detail; this is
          just the aggregate, so it must never visually compete with Balance
          del mes above it. */}
      <div className="mb-4">
        <h2 id="balance-income-heading" className="text-label">Ingresos fijos</h2>
        <p className="mt-1 text-lg font-semibold tabular-nums">{formatCurrency(expected)} esperados</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          <span className="text-success">{formatCurrency(received)} cobrados</span>
          {pending > 0 && (
            <>
              {' '}·{' '}
              <span className="text-warning">{formatCurrency(pending)} pendientes</span>
            </>
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fixed.map((instance, idx) => (
          <IncomeCard key={instance.id} instance={instance} onMarkReceived={onMarkReceived} delayMs={Math.min(idx, 6) * 50} />
        ))}
      </div>
    </section>
  )
}
