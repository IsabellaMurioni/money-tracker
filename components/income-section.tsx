'use client'

import React, { useState } from 'react'
import { Pause, Play, Pencil, Trash2, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { IncomeFormDialog } from '@/components/income-form-dialog'
import type { RecurringIncome } from '@/types'
import type { RecurringIncomeInput, ExtraIncomeInput } from '@/services/storage'
import { formatCurrency, MONTH_NAMES } from '@/utils/helpers'
import { cn } from '@/lib/utils'

interface IncomeSectionProps {
  recurringIncomes: RecurringIncome[]
  onAddRecurring: (input: RecurringIncomeInput) => void
  onUpdateRecurring: (id: string, input: Partial<RecurringIncomeInput>) => void
  onSetActive: (id: string, active: boolean) => void
  onDeleteRecurring: (id: string) => void
  onAddExtra: (input: ExtraIncomeInput) => void
}

function frequencyLabel(r: RecurringIncome): string {
  if (r.frequency === 'monthly') return 'Todos los meses'
  const months = (r.selectedMonths || []).map(m => MONTH_NAMES[m - 1].slice(0, 3))
  return months.join(', ') || 'Sin meses'
}

// The month-by-month "which of my incomes came in" view now lives on the
// dashboard itself (components/fixed-income-cards.tsx), always visible, not
// tab-gated. This section is purely administrative: create/pause/edit/delete
// the recurring income *definitions* that generate those monthly instances.
export function IncomeSection({
  recurringIncomes,
  onAddRecurring,
  onUpdateRecurring,
  onSetActive,
  onDeleteRecurring,
  onAddExtra
}: IncomeSectionProps) {
  const [editingIncome, setEditingIncome] = useState<RecurringIncome | null>(null)

  const handleDelete = (id: string) => {
    if (window.confirm('¿Eliminar esta fuente de ingreso? El historial ya generado se conserva, pero no se generaran mas meses.')) {
      onDeleteRecurring(id)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Fuentes de ingreso recurrentes</h2>
        </div>
        <IncomeFormDialog
          onAddRecurring={onAddRecurring}
          onUpdateRecurring={onUpdateRecurring}
          onAddExtra={onAddExtra}
          editingIncome={editingIncome}
          onEditingChange={setEditingIncome}
        />
      </div>

      {recurringIncomes.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavia no agregaste ingresos recurrentes.</p>
      ) : (
        <div className="space-y-2">
          {recurringIncomes.map((r) => (
            <div
              key={r.id}
              className={cn(
                'flex items-center justify-between gap-3 rounded-lg border border-border p-3',
                !r.active && 'opacity-50'
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{r.name}</p>
                  {!r.active && (
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">Pausado</span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {formatCurrency(r.amount)} / mes — {frequencyLabel(r)}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  title={r.active ? 'Pausar' : 'Reactivar'}
                  onClick={() => onSetActive(r.id, !r.active)}
                >
                  {r.active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-9 w-9" title="Editar" onClick={() => setEditingIncome(r)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-9 w-9" title="Eliminar" onClick={() => handleDelete(r.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
