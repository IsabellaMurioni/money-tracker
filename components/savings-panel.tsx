'use client'

import { PiggyBank, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EditSavingDialog } from '@/components/transaction-list'
import type { Saving } from '@/types'
import { formatCurrency, formatDate } from '@/utils/helpers'
import { cn } from '@/lib/utils'

// Same touch-safe reveal pattern used everywhere else in the redesign - fully
// visible below sm: (no reliable hover on touch), hover/focus-revealed above it.
const REVEAL_ON_HOVER = 'opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'

interface SavingsPanelProps {
  savingsThisMonth: Saving[]
  totalThisMonth: number
  totalAllTime: number
  onEditSaving: (id: string, updates: { amount?: number; date?: string; description?: string }) => void
  onDeleteSaving: (id: string) => void
}

// Savings get their own dedicated, always-findable home (previously only a
// number buried in a stat card and an all-time total) - modest in size so it
// doesn't compete with the hero balance or Ingresos fijos, but never hidden.
export function SavingsPanel({ savingsThisMonth, totalThisMonth, totalAllTime, onEditSaving, onDeleteSaving }: SavingsPanelProps) {
  const handleDelete = (id: string) => {
    if (window.confirm('¿Eliminar este ahorro?')) onDeleteSaving(id)
  }

  return (
    <section className="rounded-xl border border-border bg-card p-5" aria-labelledby="savings-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-chart-1/15 text-chart-1">
            <PiggyBank className="h-4 w-4" />
          </div>
          <div>
            <h2 id="savings-heading" className="text-section-title">Ahorros</h2>
            <p className="text-xs text-muted-foreground">Este mes</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-financial-secondary text-chart-1">{formatCurrency(totalThisMonth)}</p>
          <p className="text-xs text-muted-foreground">Total ahorrado: {formatCurrency(totalAllTime)}</p>
        </div>
      </div>

      {savingsThisMonth.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <p className="text-sm text-muted-foreground">Todavia no registraste ahorros este mes.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {savingsThisMonth.map((saving) => (
            <div key={saving.id} className="group flex items-center justify-between gap-3 rounded-lg bg-secondary/30 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{saving.description || 'Ahorro'}</p>
                <p className="text-xs text-muted-foreground">{formatDate(saving.date)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="text-sm font-semibold text-chart-1">{formatCurrency(saving.amount)}</span>
                <EditSavingDialog saving={saving} onEdit={onEditSaving} />
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn('h-9 w-9 text-muted-foreground', REVEAL_ON_HOVER)}
                  onClick={() => handleDelete(saving.id)}
                  title="Eliminar ahorro"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Eliminar ahorro</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
