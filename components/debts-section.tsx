'use client'

import React, { useState } from 'react'
import { ChevronDown, AlertCircle, Trash2, Pencil, Plus, AlertTriangle, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { DebtFormDialog } from '@/components/debt-form-dialog'
import { DebtInstallmentRow } from '@/components/debt-installment-row'
import { DebtInstallmentChip } from '@/components/debt-installment-chip'
import type { Debt, DebtInstallment } from '@/types'
import type { DebtInput, DebtInstallmentInput, MarkInstallmentPaidInput } from '@/services/storage'
import { formatCurrency, formatDate, isDateOverdue, getTodayString, getMonthFromDate, shiftDateByMonths } from '@/utils/helpers'
import { cn } from '@/lib/utils'

interface DebtWithProgress {
  debt: Debt
  installments: DebtInstallment[]
  paid: number
  remaining: number
}

interface DebtsSectionProps {
  debtsWithProgress: DebtWithProgress[]
  totalDebtRemaining: number
  onAddDebt: (input: DebtInput) => void
  onEditDebt: (id: string, updates: { name?: string; totalAmount?: number; notes?: string }) => void
  onDeleteDebt: (id: string) => void
  onAddInstallment: (debtId: string, input: DebtInstallmentInput) => void
  onDeleteInstallment: (id: string) => void
  onMarkInstallmentPaid: (id: string, input?: MarkInstallmentPaidInput) => void
  onUnmarkInstallmentPaid: (id: string) => void
  onEditInstallment: (id: string, updates: { month?: string; dueDate?: string; amount?: number; notes?: string }) => void
}

function AddInstallmentDialog({ debtId, lastDueDate, onAdd }: { debtId: string; lastDueDate?: string; onAdd: (debtId: string, input: DebtInstallmentInput) => void }) {
  const [open, setOpen] = useState(false)
  const defaultDueDate = lastDueDate ? shiftDateByMonths(lastDueDate, 1) : getTodayString()
  const [dueDate, setDueDate] = useState(defaultDueDate)
  const [month, setMonth] = useState(getMonthFromDate(defaultDueDate))
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')

  const handleOpen = (next: boolean) => {
    if (next) {
      const d = lastDueDate ? shiftDateByMonths(lastDueDate, 1) : getTodayString()
      setDueDate(d)
      setMonth(getMonthFromDate(d))
      setAmount('')
      setError('')
    }
    setOpen(next)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const amt = parseFloat(amount)
    if (isNaN(amt) || amt <= 0) { setError('El monto tiene que ser mayor a $0.'); return }
    if (!dueDate) { setError('Elegí la fecha de vencimiento.'); return }
    if (!month) { setError('Elegí el mes de la cuota.'); return }
    onAdd(debtId, { month, dueDate, amount: amt })
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <Button type="button" size="sm" variant="outline" className="h-8 gap-1 bg-transparent" onClick={() => handleOpen(true)}>
        <Plus className="h-3.5 w-3.5" />
        Agregar cuota
      </Button>
      <DialogContent className="sm:max-w-96">
        <DialogHeader>
          <DialogTitle>Agregar cuota</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="newInstMonth">Mes</Label>
            <Input id="newInstMonth" type="month" value={month} onChange={(e) => setMonth(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newInstDue">Vencimiento</Label>
            <Input id="newInstDue" type="date" value={dueDate} onChange={(e) => { setDueDate(e.target.value); setMonth(getMonthFromDate(e.target.value)) }} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newInstAmount">Monto</Label>
            <Input id="newInstAmount" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          {error && <p role="alert" aria-live="polite" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" className="flex-1">Agregar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EditDebtDialog({ debt, onEdit }: { debt: Debt; onEdit: DebtsSectionProps['onEditDebt'] }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(debt.name)
  const [totalAmount, setTotalAmount] = useState(String(debt.totalAmount))
  const [notes, setNotes] = useState(debt.notes || '')
  const [error, setError] = useState('')

  const handleOpen = (next: boolean) => {
    if (next) {
      setName(debt.name)
      setTotalAmount(String(debt.totalAmount))
      setNotes(debt.notes || '')
      setError('')
    }
    setOpen(next)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) { setError('Poné un nombre para la deuda.'); return }
    const amt = parseFloat(totalAmount)
    if (isNaN(amt) || amt <= 0) { setError('El monto total tiene que ser mayor a $0.'); return }
    onEdit(debt.id, { name: name.trim(), totalAmount: amt, notes: notes.trim() || undefined })
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Editar deuda" onClick={() => handleOpen(true)}>
        <Pencil className="h-4 w-4" />
      </Button>
      <DialogContent className="sm:max-w-96">
        <DialogHeader>
          <DialogTitle>Editar deuda</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="editDebtName">Nombre</Label>
            <Input id="editDebtName" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editDebtTotal">Monto total</Label>
            <Input id="editDebtTotal" type="number" min="0" step="0.01" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} required />
            <p className="text-xs text-muted-foreground">Cambiar esto no reprograma las cuotas automaticamente.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="editDebtNotes">Notas</Label>
            <Input id="editDebtNotes" value={notes} onChange={(e) => setNotes(e.target.value)} />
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

function DebtCard({
  item,
  onEditDebt,
  onDeleteDebt,
  onAddInstallment,
  onDeleteInstallment,
  onMarkInstallmentPaid,
  onUnmarkInstallmentPaid,
  onEditInstallment
}: {
  item: DebtWithProgress
} & Pick<DebtsSectionProps, 'onEditDebt' | 'onDeleteDebt' | 'onAddInstallment' | 'onDeleteInstallment' | 'onMarkInstallmentPaid' | 'onUnmarkInstallmentPaid' | 'onEditInstallment'>) {
  const [open, setOpen] = useState(false)
  const { debt, installments, paid, remaining } = item
  const percent = debt.totalAmount > 0 ? Math.min(100, Math.round((paid / debt.totalAmount) * 100)) : 0
  const nextInstallment = installments.find(i => i.status !== 'paid')
  const nextRemaining = nextInstallment ? nextInstallment.amount - (nextInstallment.paidAmount ?? 0) : 0
  const lastDueDate = installments[installments.length - 1]?.dueDate
  const paidInstallmentCount = installments.filter(i => i.status === 'paid').length

  const handleDelete = () => {
    if (window.confirm(`¿Eliminar la deuda "${debt.name}" y todas sus cuotas?`)) {
      onDeleteDebt(debt.id)
    }
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-lg border border-border overflow-hidden">
      <div className="p-4">
        {/* Header: name + edit/delete */}
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide truncate">{debt.name}</p>
            {debt.status === 'completed' && (
              <span className="rounded-full bg-success/20 px-2 py-0.5 text-xs text-success shrink-0">Saldada</span>
            )}
          </div>
          <div className="flex items-center shrink-0 -mt-1 -mr-1">
            <EditDebtDialog debt={debt} onEdit={onEditDebt} />
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* RESTA PAGAR - the dominant number on this card */}
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Resta pagar</p>
        <p className="text-3xl sm:text-4xl font-bold tabular-nums text-destructive">{formatCurrency(remaining)}</p>

        {/* Supporting detail: total / paid / progress */}
        <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
          <span>Total: <span className="font-medium text-foreground">{formatCurrency(debt.totalAmount)}</span></span>
          <span>Pagado: <span className="font-medium text-success">{formatCurrency(paid)}</span></span>
        </div>
        <Progress value={percent} className="mt-2 h-1.5" />
        <p className="mt-1.5 text-xs text-muted-foreground">
          {paidInstallmentCount} de {installments.length} {installments.length === 1 ? 'cuota' : 'cuotas'}
        </p>

        {/* Próxima cuota - secondary, but the actionable part */}
        <div className="mt-4">
          {nextInstallment ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary/30 p-3">
              <div>
                <p className="text-xs text-muted-foreground">Proxima cuota</p>
                <p className="text-base font-semibold">{formatCurrency(nextRemaining)}</p>
                <p className="text-xs text-muted-foreground">Vence {formatDate(nextInstallment.dueDate)}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => onMarkInstallmentPaid(nextInstallment.id)}>
                  Marcar pagada
                </Button>
                <Button size="sm" variant="outline" className="bg-transparent" onClick={() => setOpen(true)}>
                  Editar
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-success/10 p-3 text-center text-sm text-success">
              Todas las cuotas pagadas
            </div>
          )}
        </div>
      </div>

      <CollapsibleTrigger className="flex w-full items-center justify-center gap-1.5 border-t border-border py-2 text-xs text-muted-foreground transition-colors hover:bg-secondary/30">
        {open ? 'Ocultar cuotas' : `Ver todas las cuotas (${installments.length})`}
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
      </CollapsibleTrigger>

      <CollapsibleContent>
        <div className="space-y-3 border-t border-border p-3">
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mes</TableHead>
                  <TableHead>Cuota</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fecha de pago</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {installments.map((installment) => (
                  <DebtInstallmentRow
                    key={installment.id}
                    installment={installment}
                    onMarkPaid={onMarkInstallmentPaid}
                    onUnmark={onUnmarkInstallmentPaid}
                    onEdit={onEditInstallment}
                    onDelete={onDeleteInstallment}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
          <AddInstallmentDialog debtId={debt.id} lastDueDate={lastDueDate} onAdd={onAddInstallment} />
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function DebtsSection({
  debtsWithProgress,
  totalDebtRemaining,
  onAddDebt,
  onEditDebt,
  onDeleteDebt,
  onAddInstallment,
  onDeleteInstallment,
  onMarkInstallmentPaid,
  onUnmarkInstallmentPaid,
  onEditInstallment
}: DebtsSectionProps) {
  const active = debtsWithProgress.filter(d => d.debt.status === 'active')
  const completed = debtsWithProgress.filter(d => d.debt.status === 'completed')

  const allPending = debtsWithProgress.flatMap(({ debt, installments }) =>
    installments.filter(i => i.status !== 'paid').map(i => ({ ...i, debtName: debt.name }))
  )
  const overdueList = allPending.filter(i => isDateOverdue(i.dueDate)).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const upcomingList = allPending.filter(i => !isDateOverdue(i.dueDate)).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const overdueTotal = overdueList.reduce((s, i) => s + (i.amount - (i.paidAmount ?? 0)), 0)
  const upcomingTotal = upcomingList.reduce((s, i) => s + (i.amount - (i.paidAmount ?? 0)), 0)
  const nearest = [...overdueList, ...upcomingList].slice(0, 5)

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-section-title">Deudas</h2>
        <DebtFormDialog onAddDebt={onAddDebt} />
      </div>

      {/* RESTA PAGAR is the answer to "how much do I still owe, total" - the
          dominant number. Everything else here is supporting detail. When
          there's genuinely nothing owed (and at least one debt exists, so
          this isn't just an empty account), swap to a calm positive state
          instead of a $0 destructive-red box - "$0 in red" reads as bad news
          when it's actually the best possible outcome. */}
      {totalDebtRemaining === 0 && debtsWithProgress.length > 0 ? (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-success/30 bg-success/5 p-4 sm:p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
            <Check className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-semibold text-success">Sin deudas pendientes</p>
            <p className="text-xs text-muted-foreground">Todas tus deudas estan saldadas</p>
          </div>
        </div>
      ) : (
        // Debt is an important attention item, so this surface gets a
        // stronger atmospheric treatment than a normal card (shadow-glow-md +
        // a faint violet wash behind the number) - but the actual status
        // color stays destructive/red throughout. The glow is decoration
        // around an unambiguous "this is money you owe" signal, never a
        // replacement for it.
        <div className="relative mb-5 overflow-hidden rounded-xl border border-destructive/30 bg-destructive/5 p-4 shadow-glow-md sm:p-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{ background: 'var(--gradient-surface-violet)' }}
          />
          <p className="text-label relative">Resta pagar</p>
          <p className="text-financial-hero relative text-destructive">{formatCurrency(totalDebtRemaining)}</p>
          <p className="relative mt-1 text-xs text-muted-foreground">Saldo pendiente de todas las deudas</p>

          <div className="mt-4 flex flex-wrap gap-4 border-t border-destructive/20 pt-3 text-sm">
            <div>
              <span className="text-muted-foreground">Proximas cuotas: </span>
              <span className="font-medium">{formatCurrency(upcomingTotal)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Cuotas vencidas: </span>
              <span className={cn('font-medium', overdueTotal > 0 && 'text-destructive')}>{formatCurrency(overdueTotal)}</span>
            </div>
          </div>
        </div>
      )}

      {overdueList.length > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Tenes {overdueList.length} {overdueList.length === 1 ? 'cuota vencida' : 'cuotas vencidas'}
        </div>
      )}

      {nearest.length > 0 && (
        <div className="mb-5 space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Cuotas mas proximas</p>
          {nearest.map((i) => (
            <DebtInstallmentChip
              key={i.id}
              installment={i}
              debtName={i.debtName}
              onMarkPaid={(id) => onMarkInstallmentPaid(id)}
            />
          ))}
        </div>
      )}

      {debtsWithProgress.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <AlertCircle className="mb-2 h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">No tenes deudas registradas</p>
        </div>
      ) : (
        <div className="space-y-3">
          {active.map((item) => (
            <DebtCard
              key={item.debt.id}
              item={item}
              onEditDebt={onEditDebt}
              onDeleteDebt={onDeleteDebt}
              onAddInstallment={onAddInstallment}
              onDeleteInstallment={onDeleteInstallment}
              onMarkInstallmentPaid={onMarkInstallmentPaid}
              onUnmarkInstallmentPaid={onUnmarkInstallmentPaid}
              onEditInstallment={onEditInstallment}
            />
          ))}
          {completed.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-xs text-muted-foreground">Saldadas</p>
              {completed.map((item) => (
                <DebtCard
                  key={item.debt.id}
                  item={item}
                  onEditDebt={onEditDebt}
                  onDeleteDebt={onDeleteDebt}
                  onAddInstallment={onAddInstallment}
                  onDeleteInstallment={onDeleteInstallment}
                  onMarkInstallmentPaid={onMarkInstallmentPaid}
                  onUnmarkInstallmentPaid={onUnmarkInstallmentPaid}
                  onEditInstallment={onEditInstallment}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
