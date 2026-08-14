'use client'

import React, { useState } from 'react'
import { Check, Circle, AlertTriangle, MoreHorizontal, Undo2, Wallet, Sparkles, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { MonthlyIncomeInstance, PaymentMethod } from '@/types'
import { PAYMENT_METHOD_LABELS } from '@/types'
import type { MarkReceivedInput } from '@/services/storage'
import { formatCurrency, formatDate, isDateOverdue, getTodayString } from '@/utils/helpers'
import { cn } from '@/lib/utils'

export interface EditIncomeInstanceInput {
  name?: string
  expectedAmount?: number
  expectedDate?: string
  category?: string
  notes?: string
  receivedAmount?: number
  receivedDate?: string
  paymentMethod?: PaymentMethod | string
}

interface FixedIncomeCardsProps {
  monthIncomeInstances: MonthlyIncomeInstance[]
  onMarkReceived: (id: string, input?: MarkReceivedInput) => void
  onUnmark: (id: string) => void
  onDeleteInstance: (id: string) => void
  onEditInstance: (id: string, updates: EditIncomeInstanceInput) => void
}

// Row-action controls in this app are usually hover-revealed
// (opacity-0 → group-hover:opacity-100), which is a real accessibility bug on
// touch devices: there is no hover event, so the control can be effectively
// invisible on mobile. Every "reveal on interaction" control in this file
// instead uses this pattern: fully visible below the sm: breakpoint (where
// hover can't be relied on), hover/focus-revealed at sm: and up (where a
// mouse is the common case).
const REVEAL_ON_HOVER = 'opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'

function MarkReceivedDialog({
  instance,
  open,
  onOpenChange,
  onMarkReceived
}: {
  instance: MonthlyIncomeInstance
  open: boolean
  onOpenChange: (open: boolean) => void
  onMarkReceived: (id: string, input?: MarkReceivedInput) => void
}) {
  const [receivedDate, setReceivedDate] = useState(getTodayString())
  const [paymentMethod, setPaymentMethod] = useState<string>('mercado-pago')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setReceivedDate(getTodayString())
      setPaymentMethod('mercado-pago')
      setNotes('')
      setError('')
    }
    onOpenChange(next)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!receivedDate) { setError('Elegí la fecha en que se cobró.'); return }
    onMarkReceived(instance.id, { receivedDate, paymentMethod, notes: notes || undefined })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle>Marcar como cobrado</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-lg bg-secondary/30 px-3 py-2">
            <p className="text-sm font-medium">{instance.name}</p>
            <p className="text-xs text-muted-foreground">{formatCurrency(instance.expectedAmount)}</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="fixedReceivedDate">Fecha de cobro</Label>
            <Input id="fixedReceivedDate" type="date" value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fixedMethod">Metodo / cuenta</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger id="fixedMethod">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(PAYMENT_METHOD_LABELS) as (keyof typeof PAYMENT_METHOD_LABELS)[]).map((m) => (
                  <SelectItem key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="fixedNotes">Notas (opcional)</Label>
            <Input id="fixedNotes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej: transferencia parcial" />
          </div>
          {error && <p role="alert" aria-live="polite" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1">Confirmar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EditIncomeDialog({
  instance,
  open,
  onOpenChange,
  onEdit
}: {
  instance: MonthlyIncomeInstance
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (id: string, updates: EditIncomeInstanceInput) => void
}) {
  const [name, setName] = useState(instance.name)
  const [expectedAmount, setExpectedAmount] = useState(String(instance.expectedAmount))
  const [expectedDate, setExpectedDate] = useState(instance.expectedDate)
  const [category, setCategory] = useState(instance.category || '')
  const [notes, setNotes] = useState(instance.notes || '')
  const [receivedAmount, setReceivedAmount] = useState(String(instance.receivedAmount ?? instance.expectedAmount))
  const [receivedDate, setReceivedDate] = useState(instance.receivedDate || getTodayString())
  const [paymentMethod, setPaymentMethod] = useState<string>(instance.paymentMethod || 'mercado-pago')
  const [error, setError] = useState('')

  const isReceived = instance.status === 'received'

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setName(instance.name)
      setExpectedAmount(String(instance.expectedAmount))
      setExpectedDate(instance.expectedDate)
      setCategory(instance.category || '')
      setNotes(instance.notes || '')
      setReceivedAmount(String(instance.receivedAmount ?? instance.expectedAmount))
      setReceivedDate(instance.receivedDate || getTodayString())
      setPaymentMethod(instance.paymentMethod || 'mercado-pago')
      setError('')
    }
    onOpenChange(next)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) { setError('Poné un nombre para este ingreso.'); return }
    const expAmt = parseFloat(expectedAmount)
    if (isNaN(expAmt) || expAmt <= 0) { setError('El monto esperado tiene que ser mayor a $0.'); return }
    if (!expectedDate) { setError('Elegí una fecha esperada.'); return }

    const updates: EditIncomeInstanceInput = {
      name: name.trim(),
      expectedAmount: expAmt,
      expectedDate,
      category: category.trim() || undefined,
      notes: notes.trim() || undefined
    }
    if (isReceived) {
      const recAmt = parseFloat(receivedAmount)
      if (isNaN(recAmt) || recAmt <= 0) { setError('El monto cobrado tiene que ser mayor a $0.'); return }
      if (!receivedDate) { setError('Elegí una fecha de cobro.'); return }
      updates.receivedAmount = recAmt
      updates.receivedDate = receivedDate
      updates.paymentMethod = paymentMethod
    }
    onEdit(instance.id, updates)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-96">
        <DialogHeader>
          <DialogTitle>Editar ingreso</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="editFixedName">Nombre</Label>
            <Input id="editFixedName" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editFixedAmount">Monto esperado</Label>
            <Input id="editFixedAmount" type="number" min="0" step="0.01" value={expectedAmount} onChange={(e) => setExpectedAmount(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editFixedDate">Fecha esperada</Label>
            <Input id="editFixedDate" type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editFixedCategory">Categoria / fuente (opcional)</Label>
            <Input id="editFixedCategory" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Ej: Freelance, Alquiler" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="editFixedNotes">Notas (opcional)</Label>
            <Input id="editFixedNotes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {isReceived && (
            <div className="space-y-3 rounded-lg border border-border p-3">
              <p className="-mt-1 text-xs text-muted-foreground">Detalle del cobro real</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="editFixedReceivedAmount" className="text-xs">Monto cobrado</Label>
                  <Input id="editFixedReceivedAmount" type="number" min="0" step="0.01" value={receivedAmount} onChange={(e) => setReceivedAmount(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editFixedReceivedDate" className="text-xs">Fecha de cobro</Label>
                  <Input id="editFixedReceivedDate" type="date" value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="editFixedMethod" className="text-xs">Metodo / cuenta</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger id="editFixedMethod">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(PAYMENT_METHOD_LABELS) as (keyof typeof PAYMENT_METHOD_LABELS)[]).map((m) => (
                      <SelectItem key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          {error && <p role="alert" aria-live="polite" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" className="flex-1">Guardar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// One income, one card - name, amount, and an unambiguous Cobrado/Pendiente
// state that never relies on color alone (icon + all-caps label + color).
function IncomeCard({
  instance,
  onMarkReceived,
  onUnmark,
  onEditInstance
}: {
  instance: MonthlyIncomeInstance
  onMarkReceived: (id: string, input?: MarkReceivedInput) => void
  onUnmark: (id: string) => void
  onEditInstance: (id: string, updates: EditIncomeInstanceInput) => void
}) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const isReceived = instance.status === 'received'
  const overdue = !isReceived && isDateOverdue(instance.expectedDate)

  return (
    <div
      className={cn(
        'group flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors',
        isReceived && 'border-success/30 bg-success/5',
        !isReceived && !overdue && 'border-warning/30 bg-warning/5',
        overdue && 'border-destructive/40 bg-destructive/5'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-muted-foreground">{instance.name}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums leading-none">
            {formatCurrency(isReceived ? (instance.receivedAmount ?? instance.expectedAmount) : instance.expectedAmount)}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className={cn('-mt-1 -mr-1 h-8 w-8 shrink-0 text-muted-foreground', REVEAL_ON_HOVER)}
          onClick={() => setEditOpen(true)}
          title="Editar ingreso"
        >
          <Pencil className="h-3.5 w-3.5" />
          <span className="sr-only">Editar {instance.name}</span>
        </Button>
      </div>

      <div>
        <div
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide',
            isReceived && 'bg-success/15 text-success',
            !isReceived && !overdue && 'bg-warning/15 text-warning',
            overdue && 'bg-destructive/15 text-destructive'
          )}
        >
          {isReceived ? <Check className="h-3.5 w-3.5" /> : overdue ? <AlertTriangle className="h-3.5 w-3.5" /> : <Circle className="h-3 w-3" />}
          {isReceived ? 'COBRADO' : overdue ? 'VENCIDO' : 'PENDIENTE'}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          {isReceived
            ? instance.receivedDate ? formatDate(instance.receivedDate) : ''
            : instance.paymentWindowLabel}
        </p>
      </div>

      {!isReceived ? (
        <div className="flex gap-2">
          <Button size="sm" className="h-9 flex-1" onClick={() => onMarkReceived(instance.id)}>
            Marcar cobrado
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 text-muted-foreground"
            onClick={() => setDetailsOpen(true)}
            title="Agregar detalles de cobro"
          >
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Agregar detalles de cobro para {instance.name}</span>
          </Button>
        </div>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className={cn('h-9 w-fit justify-start gap-1.5 -ml-2 px-2 text-muted-foreground hover:text-warning', REVEAL_ON_HOVER)}
          onClick={() => onUnmark(instance.id)}
        >
          <Undo2 className="h-3.5 w-3.5" />
          Deshacer cobro
        </Button>
      )}

      <MarkReceivedDialog instance={instance} open={detailsOpen} onOpenChange={setDetailsOpen} onMarkReceived={onMarkReceived} />
      <EditIncomeDialog instance={instance} open={editOpen} onOpenChange={setEditOpen} onEdit={onEditInstance} />
    </div>
  )
}

// One-off income never gets a card - it's not "fixed", so it's shown as a
// compact row instead, but with the same edit/delete/mark-received/undo
// capabilities the old flat list gave every instance regardless of source.
function ExtraIncomeRow({
  instance,
  isReceived,
  overdue,
  onMarkReceived,
  onUnmark,
  onEditInstance,
  onDeleteInstance
}: {
  instance: MonthlyIncomeInstance
  isReceived: boolean
  overdue: boolean
  onMarkReceived: (id: string, input?: MarkReceivedInput) => void
  onUnmark: (id: string) => void
  onEditInstance: (id: string, updates: EditIncomeInstanceInput) => void
  onDeleteInstance: (id: string) => void
}) {
  const [editOpen, setEditOpen] = useState(false)

  const handleDelete = () => {
    if (window.confirm('¿Eliminar este ingreso?')) onDeleteInstance(instance.id)
  }

  return (
    <div
      className={cn(
        'group flex items-center justify-between gap-3 rounded-lg border p-3',
        isReceived && 'border-border bg-secondary/20',
        !isReceived && !overdue && 'border-warning/30 bg-warning/5',
        overdue && 'border-destructive/40 bg-destructive/5'
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
          isReceived && 'bg-success/20 text-success',
          !isReceived && !overdue && 'bg-warning/20 text-warning',
          overdue && 'bg-destructive/20 text-destructive'
        )}>
          {isReceived ? <Check className="h-3.5 w-3.5" /> : overdue ? <AlertTriangle className="h-3.5 w-3.5" /> : <Circle className="h-3 w-3" />}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{instance.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {isReceived ? `Cobrado ${instance.receivedDate ? formatDate(instance.receivedDate) : ''}` : 'Pendiente'}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className={cn('text-sm font-semibold', isReceived ? 'text-success' : overdue ? 'text-destructive' : 'text-foreground')}>
          {formatCurrency(isReceived ? (instance.receivedAmount ?? instance.expectedAmount) : instance.expectedAmount)}
        </span>
        {!isReceived ? (
          <Button size="sm" className="h-9" onClick={() => onMarkReceived(instance.id)}>
            Marcar cobrado
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className={cn('h-9 w-9 text-muted-foreground hover:text-warning', REVEAL_ON_HOVER)}
            onClick={() => onUnmark(instance.id)}
            title="Deshacer cobro"
          >
            <Undo2 className="h-4 w-4" />
          </Button>
        )}
        <Button variant="ghost" size="icon" className={cn('h-9 w-9 text-muted-foreground', REVEAL_ON_HOVER)} onClick={() => setEditOpen(true)} title="Editar">
          <Pencil className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className={cn('h-9 w-9 text-muted-foreground', REVEAL_ON_HOVER)} onClick={handleDelete} title="Eliminar">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      <EditIncomeDialog instance={instance} open={editOpen} onOpenChange={setEditOpen} onEdit={onEditInstance} />
    </div>
  )
}

// Always-visible dashboard section (not tab-gated) - the answer to "how much
// fixed income do I have this month, and which parts are still pending".
// Splits recurring-source income (the "fixed" cards below) from one-off/extra
// income (a separate, visually smaller list) so the two are never conflated.
export function FixedIncomeCards({ monthIncomeInstances, onMarkReceived, onUnmark, onDeleteInstance, onEditInstance }: FixedIncomeCardsProps) {
  const fixed = monthIncomeInstances.filter((i) => i.recurringIncomeId)
  const extra = monthIncomeInstances.filter((i) => !i.recurringIncomeId)

  const expected = fixed.reduce((s, i) => s + i.expectedAmount, 0)
  const received = fixed
    .filter((i) => i.status === 'received')
    .reduce((s, i) => s + (i.receivedAmount ?? i.expectedAmount), 0)
  const pending = expected - received
  const pendingCount = fixed.filter((i) => i.status === 'pending').length

  return (
    <section className="rounded-xl border border-border bg-card p-5" aria-labelledby="fixed-income-heading">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="fixed-income-heading" className="text-section-title">Ingresos fijos</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {fixed.length > 0 ? (
              <>
                <span className="font-semibold text-foreground">{formatCurrency(expected)}</span> esperados este mes
              </>
            ) : (
              'Tus ingresos recurrentes del mes'
            )}
          </p>
        </div>
        {fixed.length > 0 && (
          // flex-col by default - at narrow widths (375px) "Cobrado: $X" and
          // "Pendiente: $X" side by side can overflow once amounts get long
          // (real data, not just short test fixtures). Stacks below sm:,
          // sits in a row once there's room.
          <div className="flex flex-col gap-1.5 text-sm sm:flex-row sm:gap-4">
            <div className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-success" />
              <span className="text-muted-foreground">Cobrado:</span>
              <span className="font-semibold text-success">{formatCurrency(received)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Circle className="h-3.5 w-3.5 text-warning" />
              <span className="text-muted-foreground">Pendiente:</span>
              <span className="font-semibold text-warning">{formatCurrency(pending)}</span>
            </div>
          </div>
        )}
      </div>

      {pendingCount > 0 ? (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/5 px-3 py-2.5 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
          <span>
            <span className="font-semibold text-warning">
              Tenes {pendingCount} {pendingCount === 1 ? 'ingreso pendiente' : 'ingresos pendientes'}
            </span>{' '}
            <span className="text-muted-foreground">— {formatCurrency(pending)} por cobrar</span>
          </span>
        </div>
      ) : fixed.length > 0 && (
        // Calm positive confirmation - shown once, only here (not a global
        // banner), so "everything's fine" is visible without adding noise.
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2.5 text-sm">
          <Check className="h-4 w-4 shrink-0 text-success" />
          <span>
            <span className="font-semibold text-success">Todo cobrado</span>{' '}
            <span className="text-muted-foreground">— no hay ingresos fijos pendientes este mes</span>
          </span>
        </div>
      )}

      {fixed.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Wallet className="mb-2 h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">No tenes ingresos fijos configurados para este mes.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {fixed.map((instance) => (
            <IncomeCard
              key={instance.id}
              instance={instance}
              onMarkReceived={onMarkReceived}
              onUnmark={onUnmark}
              onEditInstance={onEditInstance}
            />
          ))}
        </div>
      )}

      {extra.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="mb-3 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5" />
            Otros ingresos este mes
          </p>
          <div className="space-y-2">
            {extra.map((instance) => {
              const isReceived = instance.status === 'received'
              const overdue = !isReceived && isDateOverdue(instance.expectedDate)
              return (
                <ExtraIncomeRow
                  key={instance.id}
                  instance={instance}
                  isReceived={isReceived}
                  overdue={overdue}
                  onMarkReceived={onMarkReceived}
                  onUnmark={onUnmark}
                  onEditInstance={onEditInstance}
                  onDeleteInstance={onDeleteInstance}
                />
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
