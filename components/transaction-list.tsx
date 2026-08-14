'use client'

import React, { useState } from 'react'
import { Trash2, Undo2, Pencil, GraduationCap, Utensils, ShoppingBag, PartyPopper, Car, Receipt, HeartPulse, MoreHorizontal, PiggyBank, TrendingUp, Landmark } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Expense, Saving, MonthlyIncomeInstance, DebtInstallment, ExpenseCategory, PaymentMethod } from '@/types'
import { CATEGORY_LABELS, PAYMENT_METHOD_LABELS } from '@/types'
import { formatCurrency, formatDate } from '@/utils/helpers'
import { cn } from '@/lib/utils'

// opacity-0 + group-hover is a hover-only reveal, which never fires on touch
// devices - below sm: (where hover can't be relied on) these controls stay
// fully visible; at sm: and up they hover/focus-reveal as before.
const REVEAL_ON_HOVER = 'opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'

const CATEGORY_ICONS: Record<ExpenseCategory, React.ReactNode> = {
  'facultad': <GraduationCap className="h-4 w-4" />,
  'comida': <Utensils className="h-4 w-4" />,
  'gastos-extra': <ShoppingBag className="h-4 w-4" />,
  'salidas': <PartyPopper className="h-4 w-4" />,
  'transporte': <Car className="h-4 w-4" />,
  'servicios': <Receipt className="h-4 w-4" />,
  'salud': <HeartPulse className="h-4 w-4" />,
  'otro': <MoreHorizontal className="h-4 w-4" />
}

type Row =
  | { kind: 'expense'; date: string; data: Expense }
  | { kind: 'saving'; date: string; data: Saving }
  | { kind: 'income'; date: string; data: MonthlyIncomeInstance }
  | { kind: 'debt'; date: string; data: DebtInstallment & { debtName: string } }

interface TransactionListProps {
  expenses?: Expense[]
  savings?: Saving[]
  receivedIncome?: MonthlyIncomeInstance[]
  paidInstallments?: (DebtInstallment & { debtName: string })[]
  onDeleteExpense?: (id: string) => void
  onEditExpense?: (id: string, updates: { category?: ExpenseCategory; paymentMethod?: PaymentMethod; amount?: number; date?: string; description?: string }) => void
  onDeleteSaving?: (id: string) => void
  onEditSaving?: (id: string, updates: { amount?: number; date?: string; description?: string }) => void
  onUnmarkIncome?: (id: string) => void
  onUnmarkInstallment?: (id: string) => void
  emptyMessage?: string
}

function EditExpenseDialog({ expense, onEdit }: { expense: Expense; onEdit: TransactionListProps['onEditExpense'] }) {
  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState<ExpenseCategory>(expense.category)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(expense.paymentMethod)
  const [amount, setAmount] = useState(String(expense.amount))
  const [date, setDate] = useState(expense.date)
  const [description, setDescription] = useState(expense.description || '')
  const [error, setError] = useState('')

  const handleOpen = (next: boolean) => {
    if (next) {
      setCategory(expense.category)
      setPaymentMethod(expense.paymentMethod)
      setAmount(String(expense.amount))
      setDate(expense.date)
      setDescription(expense.description || '')
      setError('')
    }
    setOpen(next)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const amt = parseFloat(amount)
    if (isNaN(amt) || amt <= 0) { setError('El monto tiene que ser mayor a $0.'); return }
    if (!date) { setError('Elegí una fecha.'); return }
    onEdit?.(expense.id, { category, paymentMethod, amount: amt, date, description: description || undefined })
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <Button variant="ghost" size="icon" onClick={() => handleOpen(true)} className={cn('h-9 w-9', REVEAL_ON_HOVER)} title="Editar gasto">
        <Pencil className="h-4 w-4" />
      </Button>
      <DialogContent className="sm:max-w-96">
        <DialogHeader>
          <DialogTitle>Editar gasto</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="editExpenseAmount">Monto</Label>
            <Input id="editExpenseAmount" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editExpenseDate">Fecha</Label>
            <Input id="editExpenseDate" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editExpenseCategory">Categoria</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as ExpenseCategory)}>
              <SelectTrigger id="editExpenseCategory">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => (
                  <SelectItem key={cat} value={cat}>{CATEGORY_LABELS[cat]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="editExpenseMethod">Metodo de pago</Label>
            <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
              <SelectTrigger id="editExpenseMethod">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
                  <SelectItem key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="editExpenseDesc">Descripcion (opcional)</Label>
            <Input id="editExpenseDesc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          {error && <p role="alert" aria-live="polite" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" className="flex-1">Guardar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function EditSavingDialog({ saving, onEdit }: { saving: Saving; onEdit: (id: string, updates: { amount?: number; date?: string; description?: string }) => void }) {
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState(String(saving.amount))
  const [date, setDate] = useState(saving.date)
  const [description, setDescription] = useState(saving.description || '')
  const [error, setError] = useState('')

  const handleOpen = (next: boolean) => {
    if (next) {
      setAmount(String(saving.amount))
      setDate(saving.date)
      setDescription(saving.description || '')
      setError('')
    }
    setOpen(next)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const amt = parseFloat(amount)
    if (isNaN(amt) || amt <= 0) { setError('El monto tiene que ser mayor a $0.'); return }
    if (!date) { setError('Elegí una fecha.'); return }
    onEdit?.(saving.id, { amount: amt, date, description: description || undefined })
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <Button variant="ghost" size="icon" onClick={() => handleOpen(true)} className={cn('h-9 w-9', REVEAL_ON_HOVER)} title="Editar ahorro">
        <Pencil className="h-4 w-4" />
      </Button>
      <DialogContent className="sm:max-w-96">
        <DialogHeader>
          <DialogTitle>Editar ahorro</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="editSavingAmount">Monto</Label>
            <Input id="editSavingAmount" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editSavingDate">Fecha</Label>
            <Input id="editSavingDate" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editSavingDesc">Descripcion (opcional)</Label>
            <Input id="editSavingDesc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          {error && <p role="alert" aria-live="polite" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" className="flex-1">Guardar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function TransactionList({
  expenses = [],
  savings = [],
  receivedIncome = [],
  paidInstallments = [],
  onDeleteExpense,
  onEditExpense,
  onDeleteSaving,
  onEditSaving,
  onUnmarkIncome,
  onUnmarkInstallment,
  emptyMessage = 'No hay transacciones'
}: TransactionListProps) {
  const rows: Row[] = [
    ...expenses.map((e): Row => ({ kind: 'expense', date: e.date, data: e })),
    ...savings.map((s): Row => ({ kind: 'saving', date: s.date, data: s })),
    ...receivedIncome.map((i): Row => ({ kind: 'income', date: i.receivedDate || i.expectedDate, data: i })),
    ...paidInstallments.map((i): Row => ({ kind: 'debt', date: i.paidDate || i.dueDate, data: i }))
  ].sort((a, b) => b.date.localeCompare(a.date))

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {rows.map((row) => {
        if (row.kind === 'expense') {
          const expense = row.data
          return (
            <div key={`e-${expense.id}`} className="group flex items-center justify-between rounded-lg border border-border bg-secondary/30 p-3 transition-all hover:bg-secondary/50">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="rounded-lg bg-destructive/15 p-2 text-destructive shrink-0">
                  {CATEGORY_ICONS[expense.category]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{CATEGORY_LABELS[expense.category]}</p>
                  <p className="text-xs text-muted-foreground truncate">{expense.description || formatDate(expense.date)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-destructive">-{formatCurrency(expense.amount)}</span>
                {onEditExpense && <EditExpenseDialog expense={expense} onEdit={onEditExpense} />}
                {onDeleteExpense && (
                  <Button variant="ghost" size="icon" onClick={() => onDeleteExpense(expense.id)} className={cn('h-9 w-9', REVEAL_ON_HOVER)}>
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Eliminar gasto</span>
                  </Button>
                )}
              </div>
            </div>
          )
        }

        if (row.kind === 'saving') {
          const saving = row.data
          return (
            <div key={`s-${saving.id}`} className="group flex items-center justify-between rounded-lg border border-border bg-secondary/30 p-3 transition-all hover:bg-secondary/50">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="rounded-lg bg-chart-1/20 p-2 text-chart-1 shrink-0">
                  <PiggyBank className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">Ahorro</p>
                  <p className="text-xs text-muted-foreground truncate">{saving.description || formatDate(saving.date)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-chart-1">{formatCurrency(saving.amount)}</span>
                {onEditSaving && <EditSavingDialog saving={saving} onEdit={onEditSaving} />}
                {onDeleteSaving && (
                  <Button variant="ghost" size="icon" onClick={() => onDeleteSaving(saving.id)} className={cn('h-9 w-9', REVEAL_ON_HOVER)}>
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Eliminar ahorro</span>
                  </Button>
                )}
              </div>
            </div>
          )
        }

        if (row.kind === 'income') {
          const income = row.data
          return (
            <div key={`i-${income.id}`} className="group flex items-center justify-between rounded-lg border border-border bg-secondary/30 p-3 transition-all hover:bg-secondary/50">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="rounded-lg bg-success/20 p-2 text-success shrink-0">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{income.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {income.category ? `${income.category} — ` : ''}{formatDate(income.receivedDate || income.expectedDate)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-success">+{formatCurrency(income.receivedAmount ?? income.expectedAmount)}</span>
                {onUnmarkIncome && (
                  <Button variant="ghost" size="icon" onClick={() => onUnmarkIncome(income.id)} className={cn('h-9 w-9 hover:text-warning', REVEAL_ON_HOVER)} title="Deshacer cobro">
                    <Undo2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          )
        }

        // debt payment
        const installment = row.data
        return (
          <div key={`d-${installment.id}`} className="group flex items-center justify-between rounded-lg border border-border bg-secondary/30 p-3 transition-all hover:bg-secondary/50">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="rounded-lg bg-destructive/15 p-2 text-destructive shrink-0">
                <Landmark className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{installment.debtName}</p>
                <p className="text-xs text-muted-foreground truncate">
                  Cuota {installment.installmentNumber}{installment.status === 'partial' ? ' (parcial)' : ''} — {formatDate(installment.paidDate || installment.dueDate)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-destructive">-{formatCurrency(installment.paidAmount ?? installment.amount)}</span>
              {onUnmarkInstallment && (
                <Button variant="ghost" size="icon" onClick={() => onUnmarkInstallment(installment.id)} className={cn('h-9 w-9 hover:text-warning', REVEAL_ON_HOVER)} title="Deshacer pago">
                  <Undo2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
