'use client'

import React, { useState } from 'react'
import { Plus, Trash2, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { DebtInput, DebtInstallmentInput } from '@/services/storage'
import { formatCurrency, getTodayString, shiftDateByMonths, getMonthFromDate } from '@/utils/helpers'
import { cn } from '@/lib/utils'

interface DebtFormDialogProps {
  onAddDebt: (input: DebtInput) => void
  /** Custom trigger element (e.g. a mobile FAB menu item) - same dialog,
   *  same creation flow, just a different way to open it. */
  trigger?: React.ReactNode
}

interface DraftInstallment {
  localId: string
  month: string
  dueDate: string
  amount: string
}

let localIdCounter = 0
function nextLocalId() {
  localIdCounter += 1
  return `draft-${localIdCounter}`
}

function makeRow(month: string, dueDate: string, amount: string): DraftInstallment {
  return { localId: nextLocalId(), month, dueDate, amount }
}

export function DebtFormDialog({ onAddDebt, trigger }: DebtFormDialogProps) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [notes, setNotes] = useState('')
  const [installments, setInstallments] = useState<DraftInstallment[]>([])
  const [quickGenOpen, setQuickGenOpen] = useState(false)
  const [quickCount, setQuickCount] = useState('3')
  const [quickFirstDue, setQuickFirstDue] = useState(getTodayString())
  const [error, setError] = useState('')

  const resetForm = () => {
    setName('')
    setTotalAmount('')
    setNotes('')
    setInstallments([])
    setQuickGenOpen(false)
    setQuickCount('3')
    setQuickFirstDue(getTodayString())
    setError('')
  }

  const scheduled = installments.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0)
  const total = parseFloat(totalAmount) || 0
  const remaining = total - scheduled

  const addRow = () => {
    const last = installments[installments.length - 1]
    const dueDate = last ? shiftDateByMonths(last.dueDate, 1) : getTodayString()
    const month = getMonthFromDate(dueDate)
    const defaultAmount = remaining > 0 ? String(remaining) : ''
    setInstallments([...installments, makeRow(month, dueDate, defaultAmount)])
  }

  const updateRow = (localId: string, updates: Partial<DraftInstallment>) => {
    setInstallments(installments.map(i => i.localId === localId ? { ...i, ...updates } : i))
  }

  const removeRow = (localId: string) => {
    setInstallments(installments.filter(i => i.localId !== localId))
  }

  const handleDueDateChange = (localId: string, dueDate: string) => {
    updateRow(localId, { dueDate, month: dueDate ? getMonthFromDate(dueDate) : '' })
  }

  const handleQuickGenerate = () => {
    setError('')
    const count = parseInt(quickCount)
    if (isNaN(count) || count <= 0) { setError('La cantidad de cuotas tiene que ser mayor a 0.'); return }
    if (!quickFirstDue) { setError('Elegí la fecha del primer vencimiento.'); return }
    const base = remaining > 0 ? remaining : total
    if (base <= 0) { setError('Ya programaste el total de la deuda - no queda monto para generar cuotas.'); return }
    const each = Math.floor((base / count) * 100) / 100
    const rows: DraftInstallment[] = []
    for (let idx = 0; idx < count; idx++) {
      const dueDate = shiftDateByMonths(quickFirstDue, idx)
      // last installment absorbs the rounding remainder
      const amount = idx === count - 1 ? base - each * (count - 1) : each
      rows.push(makeRow(getMonthFromDate(dueDate), dueDate, String(Math.round(amount * 100) / 100)))
    }
    setInstallments([...installments, ...rows])
    setQuickGenOpen(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) { setError('Poné un nombre para la deuda.'); return }
    const totalNum = parseFloat(totalAmount)
    if (isNaN(totalNum) || totalNum <= 0) { setError('El monto total tiene que ser mayor a $0.'); return }

    const validInstallments: DebtInstallmentInput[] = installments
      .filter(i => i.month && i.dueDate && (parseFloat(i.amount) || 0) > 0)
      .map(i => ({ month: i.month, dueDate: i.dueDate, amount: parseFloat(i.amount) }))

    if (validInstallments.length === 0) { setError('Agregá al menos una cuota con fecha y monto validos.'); return }

    onAddDebt({
      name: name.trim(),
      totalAmount: totalNum,
      notes: notes.trim() || undefined,
      installments: validInstallments
    })

    resetForm()
    setOpen(false)
  }

  const canSubmit = name.trim() && total > 0 && installments.some(i => (parseFloat(i.amount) || 0) > 0 && i.dueDate)

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm() }}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" className="gap-1">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Nueva deuda</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nueva deuda</DialogTitle>
          <DialogDescription>Definí las cuotas una por una - no tienen que ser iguales.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="debtName">Nombre / descripcion</Label>
            <Input id="debtName" placeholder="Ej: Marce" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="debtTotal">Monto total de la deuda</Label>
            <Input
              id="debtTotal"
              type="number"
              placeholder="0"
              min="0"
              step="0.01"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="debtNotes">Notas (opcional)</Label>
            <Textarea id="debtNotes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>

          {/* Cuotas builder */}
          <div className="space-y-2 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <Label>Cuotas</Label>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" className="h-8 gap-1 text-xs" onClick={() => setQuickGenOpen(!quickGenOpen)}>
                  <Wand2 className="h-3.5 w-3.5" />
                  Generar iguales
                </Button>
                <Button type="button" size="sm" className="h-8 gap-1 text-xs" onClick={addRow}>
                  <Plus className="h-3.5 w-3.5" />
                  Agregar cuota
                </Button>
              </div>
            </div>

            {quickGenOpen && (
              <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-secondary/30 p-3">
                <div className="space-y-1">
                  <Label htmlFor="quickCount" className="text-xs">Cantidad</Label>
                  <Input id="quickCount" type="number" min="1" className="h-8 w-20" value={quickCount} onChange={(e) => setQuickCount(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="quickFirstDue" className="text-xs">Primer vencimiento</Label>
                  <Input id="quickFirstDue" type="date" className="h-8" value={quickFirstDue} onChange={(e) => setQuickFirstDue(e.target.value)} />
                </div>
                <Button type="button" size="sm" className="h-8" onClick={handleQuickGenerate}>
                  Generar
                </Button>
              </div>
            )}

            {installments.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Todavia no agregaste ninguna cuota.
              </p>
            ) : (
              <div className="space-y-2">
                {installments.map((row, idx) => (
                  <div key={row.localId} className="flex items-end gap-2 rounded-lg border border-border p-2">
                    <span className="pb-2 text-xs text-muted-foreground w-14 shrink-0">Cuota {idx + 1}</span>
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs text-muted-foreground">Vencimiento</Label>
                      <Input
                        type="date"
                        className="h-8 text-xs"
                        value={row.dueDate}
                        onChange={(e) => handleDueDateChange(row.localId, e.target.value)}
                      />
                    </div>
                    <div className="w-28 space-y-1">
                      <Label className="text-xs text-muted-foreground">Monto</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        className="h-8 text-xs"
                        value={row.amount}
                        onChange={(e) => updateRow(row.localId, { amount: e.target.value })}
                      />
                    </div>
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => removeRow(row.localId)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Live calculation */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="rounded-lg bg-secondary/30 px-2 py-2 text-center">
                <p className="text-xs text-muted-foreground">Total deuda</p>
                <p className="text-sm font-semibold">{formatCurrency(total)}</p>
              </div>
              <div className="rounded-lg bg-secondary/30 px-2 py-2 text-center">
                <p className="text-xs text-muted-foreground">Programado</p>
                <p className="text-sm font-semibold">{formatCurrency(scheduled)}</p>
              </div>
              <div className={cn(
                'rounded-lg px-2 py-2 text-center',
                remaining === 0 ? 'bg-success/10' : 'bg-warning/10'
              )}>
                <p className="text-xs text-muted-foreground">{remaining >= 0 ? 'Falta programar' : 'Excede el total'}</p>
                <p className={cn('text-sm font-semibold', remaining === 0 ? 'text-success' : 'text-warning')}>
                  {formatCurrency(Math.abs(remaining))}
                </p>
              </div>
            </div>
          </div>

          {error && <p role="alert" aria-live="polite" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={!canSubmit}>Crear deuda</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
