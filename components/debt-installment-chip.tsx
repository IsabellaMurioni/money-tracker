'use client'

import { Check, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { DebtInstallment } from '@/types'
import { formatCurrency, formatDate, formatMonthName, isDateOverdue } from '@/utils/helpers'
import { cn } from '@/lib/utils'

interface DebtInstallmentChipProps {
  installment: DebtInstallment
  debtName: string
  onMarkPaid: (id: string) => void
}

// Compact card-row for a single installment shown outside the debt detail
// table (dashboard "Deudas de [mes]", "Cuotas mas proximas"). Mirrors the
// income row's visual language so both money-in and money-out lists read
// the same way.
export function DebtInstallmentChip({ installment, debtName, onMarkPaid }: DebtInstallmentChipProps) {
  const overdue = installment.status !== 'paid' && isDateOverdue(installment.dueDate)
  const remaining = installment.amount - (installment.paidAmount ?? 0)

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-lg border p-3',
        installment.status === 'paid' && 'border-border bg-secondary/20',
        installment.status !== 'paid' && !overdue && 'border-border bg-secondary/10',
        overdue && 'border-destructive/40 bg-destructive/5'
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate">{debtName} — Cuota {installment.installmentNumber}</p>
        <p className={cn('text-xs truncate', overdue ? 'text-destructive' : 'text-muted-foreground')}>
          {installment.status === 'paid'
            ? `Pagada${installment.paidDate ? ` el ${formatDate(installment.paidDate)}` : ''}`
            : `${formatMonthName(installment.month)} — Vence ${formatDate(installment.dueDate)}${installment.status === 'partial' ? ` — pagado ${formatCurrency(installment.paidAmount ?? 0)}` : ''}`}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {overdue && <AlertTriangle className="h-4 w-4 text-destructive" />}
        {installment.status === 'paid' && <Check className="h-4 w-4 text-success" />}
        <span className={cn(
          'text-sm font-semibold',
          installment.status === 'paid' ? 'text-success' : overdue ? 'text-destructive' : 'text-foreground'
        )}>
          {formatCurrency(installment.status === 'paid' ? installment.amount : remaining)}
        </span>
        {installment.status !== 'paid' && (
          <Button size="sm" className="h-8" onClick={() => onMarkPaid(installment.id)}>
            Marcar pagada
          </Button>
        )}
      </div>
    </div>
  )
}
