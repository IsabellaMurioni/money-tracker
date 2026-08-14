'use client'

import React, { useState } from 'react'
import { Check, Circle, AlertTriangle, Undo2, Pencil, Trash2, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TableCell, TableRow } from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { DebtInstallment } from '@/types'
import type { MarkInstallmentPaidInput } from '@/services/storage'
import { formatCurrency, formatDate, formatMonthName, isDateOverdue, getTodayString } from '@/utils/helpers'
import { cn } from '@/lib/utils'

interface DebtInstallmentRowProps {
  installment: DebtInstallment
  onMarkPaid: (id: string, input?: MarkInstallmentPaidInput) => void
  onUnmark: (id: string) => void
  onEdit: (id: string, updates: { month?: string; dueDate?: string; amount?: number; notes?: string }) => void
  onDelete: (id: string) => void
}

export function DebtInstallmentRow({ installment, onMarkPaid, onUnmark, onEdit, onDelete }: DebtInstallmentRowProps) {
  const [payOpen, setPayOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)

  const remaining = installment.amount - (installment.paidAmount ?? 0)
  const [payAmount, setPayAmount] = useState(String(remaining))
  const [paidDate, setPaidDate] = useState(getTodayString())
  const [payNotes, setPayNotes] = useState('')

  const [editMonth, setEditMonth] = useState(installment.month)
  const [editDueDate, setEditDueDate] = useState(installment.dueDate)
  const [editAmount, setEditAmount] = useState(String(installment.amount))
  const [editNotes, setEditNotes] = useState(installment.notes || '')

  const overdue = installment.status !== 'paid' && isDateOverdue(installment.dueDate)

  const openPayDialog = () => {
    setPayAmount(String(remaining))
    setPaidDate(getTodayString())
    setPayNotes('')
    setPayError('')
    setPayOpen(true)
  }

  const openEditDialog = () => {
    setEditMonth(installment.month)
    setEditDueDate(installment.dueDate)
    setEditAmount(String(installment.amount))
    setEditNotes(installment.notes || '')
    setEditError('')
    setEditOpen(true)
  }

  const handleQuickPay = () => onMarkPaid(installment.id)

  const [payError, setPayError] = useState('')
  const [editError, setEditError] = useState('')

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const amount = parseFloat(payAmount)
    if (isNaN(amount) || amount <= 0) { setPayError('El monto pagado tiene que ser mayor a $0.'); return }
    if (amount > remaining) { setPayError(`No podes pagar mas de lo restante (${formatCurrency(remaining)}).`); return }
    if (!paidDate) { setPayError('Elegí la fecha de pago.'); return }
    onMarkPaid(installment.id, { amount, paidDate, notes: payNotes || undefined })
    setPayOpen(false)
  }

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const amount = parseFloat(editAmount)
    if (isNaN(amount) || amount <= 0) { setEditError('El monto tiene que ser mayor a $0.'); return }
    if (!editDueDate) { setEditError('Elegí la fecha de vencimiento.'); return }
    if (!editMonth) { setEditError('Elegí el mes de la cuota.'); return }
    onEdit(installment.id, { month: editMonth, dueDate: editDueDate, amount, notes: editNotes || undefined })
    setEditOpen(false)
  }

  const handleDelete = () => {
    const warn = installment.status !== 'pending'
      ? `La cuota ${installment.installmentNumber} ya tiene pagos registrados. ¿Eliminarla igual? Se perderá ese historial.`
      : `¿Eliminar la cuota ${installment.installmentNumber}?`
    if (window.confirm(warn)) onDelete(installment.id)
  }

  return (
    <TableRow className={cn(overdue && 'bg-destructive/5')}>
      <TableCell className="font-medium">
        {formatMonthName(installment.month)}
        <span className="block text-xs font-normal text-muted-foreground">Cuota {installment.installmentNumber}</span>
      </TableCell>
      <TableCell>
        {formatCurrency(installment.amount)}
        {installment.status === 'partial' && (
          <span className="block text-xs text-warning">
            Pagado {formatCurrency(installment.paidAmount ?? 0)} — falta {formatCurrency(remaining)}
          </span>
        )}
      </TableCell>
      <TableCell>
        {installment.status === 'paid' && (
          <div className="flex items-center gap-1.5 text-success">
            <Check className="h-3.5 w-3.5" />
            <span className="text-xs">Pagada</span>
          </div>
        )}
        {installment.status === 'partial' && (
          <div className="flex items-center gap-1.5 text-warning">
            <Circle className="h-3 w-3" />
            <span className="text-xs">Parcial — vence {formatDate(installment.dueDate)}</span>
          </div>
        )}
        {installment.status === 'pending' && !overdue && (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Circle className="h-3 w-3" />
            <span className="text-xs">Pendiente — vence {formatDate(installment.dueDate)}</span>
          </div>
        )}
        {overdue && (
          <div className="flex items-center gap-1.5 text-destructive">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span className="text-xs">Vencida desde {formatDate(installment.dueDate)}</span>
          </div>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground">
        {installment.status === 'paid' ? formatDate(installment.paidDate || installment.dueDate) : '—'}
      </TableCell>
      <TableCell>
        <div className="flex items-center justify-end gap-1">
          {installment.status !== 'paid' ? (
            <Button size="sm" className="h-8" onClick={handleQuickPay}>
              Marcar pagada
            </Button>
          ) : (
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-warning" onClick={() => onUnmark(installment.id)} title="Deshacer pago">
              <Undo2 className="h-4 w-4" />
            </Button>
          )}
          {installment.status !== 'paid' && (
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={openPayDialog} title="Pago parcial / con detalles">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={openEditDialog} title="Editar cuota">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={handleDelete} title="Eliminar cuota">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>

      {/* Pay with details / partial payment dialog */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="sm:max-w-96">
          <DialogHeader>
            <DialogTitle>Pagar cuota {installment.installmentNumber}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePaySubmit} className="space-y-4">
            <div className="rounded-lg bg-secondary/30 px-3 py-2 text-sm">
              Restante: <span className="font-medium">{formatCurrency(remaining)}</span> de {formatCurrency(installment.amount)}
            </div>
            <div className="space-y-2">
              <Label htmlFor="payAmount">Monto pagado</Label>
              <Input id="payAmount" type="number" min="0" max={remaining} step="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
              <p className="text-xs text-muted-foreground">Si pagás menos del total, la cuota queda como parcial.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="paidDate">Fecha de pago</Label>
              <Input id="paidDate" type="date" value={paidDate} onChange={(e) => setPaidDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payNotes">Notas (opcional)</Label>
              <Input id="payNotes" value={payNotes} onChange={(e) => setPayNotes(e.target.value)} />
            </div>
            {payError && <p role="alert" aria-live="polite" className="text-sm text-destructive">{payError}</p>}
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => setPayOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">Confirmar pago</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit schedule dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-96">
          <DialogHeader>
            <DialogTitle>Editar cuota {installment.installmentNumber}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="instMonth">Mes</Label>
              <Input id="instMonth" type="month" value={editMonth} onChange={(e) => setEditMonth(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instDue">Vencimiento</Label>
              <Input id="instDue" type="date" value={editDueDate} onChange={(e) => setEditDueDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instAmount">Monto</Label>
              <Input id="instAmount" type="number" min="0" step="0.01" value={editAmount} onChange={(e) => setEditAmount(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instNotes">Notas (opcional)</Label>
              <Input id="instNotes" value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
            </div>
            {installment.status !== 'pending' && (
              <p className="text-xs text-muted-foreground">
                Esto no modifica el historial de pago ya registrado (monto pagado, fecha de pago).
              </p>
            )}
            {editError && <p role="alert" aria-live="polite" className="text-sm text-destructive">{editError}</p>}
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => setEditOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">Guardar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </TableRow>
  )
}
