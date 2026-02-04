'use client'

import React from 'react'
import { useState } from 'react'
import { Plus, Trash2, Check, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { Debt } from '@/types'
import { formatCurrency, formatDate } from '@/utils/helpers'
import { cn } from '@/lib/utils'

interface DebtSectionProps {
  debts: Debt[]
  totalDebt: number
  onAddDebt: (debt: {
    personName: string
    amount: number
    reason?: string
    date: string
  }) => void
  onMarkAsPaid: (id: string) => void
  onDeleteDebt: (id: string) => void
}

export function DebtSection({
  debts,
  totalDebt,
  onAddDebt,
  onMarkAsPaid,
  onDeleteDebt
}: DebtSectionProps) {
  const [open, setOpen] = useState(false)
  const [personName, setPersonName] = useState('')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])

  const resetForm = () => {
    setPersonName('')
    setAmount('')
    setReason('')
    setDate(new Date().toISOString().split('T')[0])
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0 || !personName.trim()) return

    onAddDebt({
      personName: personName.trim(),
      amount: numAmount,
      reason: reason.trim() || undefined,
      date
    })

    resetForm()
    setOpen(false)
  }

  const unpaidDebts = debts.filter(d => !d.isPaid)
  const paidDebts = debts.filter(d => d.isPaid)

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Lo que debo</h2>
          <p className="text-sm text-muted-foreground">
            Total: <span className="font-medium text-destructive">{formatCurrency(totalDebt)}</span>
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Deuda</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Nueva deuda</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="personName">Persona</Label>
                <Input
                  id="personName"
                  type="text"
                  placeholder="Nombre de la persona"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="debtAmount">Monto</Label>
                <Input
                  id="debtAmount"
                  type="number"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="debtDate">Fecha</Label>
                <Input
                  id="debtDate"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="debtReason">Motivo (opcional)</Label>
                <Input
                  id="debtReason"
                  type="text"
                  placeholder="Ej: Prestamo, almuerzo, etc."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1">
                  Guardar
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {debts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <AlertCircle className="mb-2 h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">No tienes deudas registradas</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Unpaid debts */}
          {unpaidDebts.length > 0 && (
            <div className="space-y-2">
              {unpaidDebts.map((debt) => (
                <div
                  key={debt.id}
                  className="group flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/5 p-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{debt.personName}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {debt.reason || formatDate(debt.date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-destructive">
                      {formatCurrency(debt.amount)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onMarkAsPaid(debt.id)}
                      className="h-8 w-8 text-success hover:text-success hover:bg-success/10"
                      title="Marcar como pagada"
                    >
                      <Check className="h-4 w-4" />
                      <span className="sr-only">Marcar como pagada</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDeleteDebt(debt.id)}
                      className="h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Eliminar</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Paid debts */}
          {paidDebts.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Pagadas</p>
              {paidDebts.map((debt) => (
                <div
                  key={debt.id}
                  className="group flex items-center justify-between rounded-lg bg-secondary/30 p-3 opacity-60"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium line-through truncate">{debt.personName}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {debt.reason || formatDate(debt.date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-muted-foreground line-through">
                      {formatCurrency(debt.amount)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDeleteDebt(debt.id)}
                      className="h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Eliminar</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
