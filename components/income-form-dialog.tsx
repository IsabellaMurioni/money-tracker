'use client'

import React, { useState, useEffect } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { RecurringIncome, PaymentWindow } from '@/types'
import { PAYMENT_WINDOW_LABELS } from '@/types'
import type { RecurringIncomeInput, ExtraIncomeInput } from '@/services/storage'
import { MONTH_NAMES, getTodayString } from '@/utils/helpers'
import { cn } from '@/lib/utils'

interface IncomeFormDialogProps {
  onAddRecurring: (input: RecurringIncomeInput) => void
  onUpdateRecurring: (id: string, input: Partial<RecurringIncomeInput>) => void
  onAddExtra: (input: ExtraIncomeInput) => void
  editingIncome?: RecurringIncome | null
  onEditingChange?: (income: RecurringIncome | null) => void
  trigger?: React.ReactNode
}

const emptyRecurring = {
  name: '',
  amount: '',
  frequency: 'monthly' as 'monthly' | 'selected-months',
  selectedMonths: [] as number[],
  startDate: getTodayString().slice(0, 8) + '01',
  endDate: '',
  paymentWindow: 'first-week' as PaymentWindow,
  expectedDay: '',
  notes: ''
}

export function IncomeFormDialog({
  onAddRecurring,
  onUpdateRecurring,
  onAddExtra,
  editingIncome,
  onEditingChange,
  trigger
}: IncomeFormDialogProps) {
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'recurring' | 'extra'>('recurring')

  const [recurring, setRecurring] = useState(emptyRecurring)

  // Extra income state
  const [extraName, setExtraName] = useState('')
  const [extraAmount, setExtraAmount] = useState('')
  const [extraDate, setExtraDate] = useState(getTodayString())
  const [extraCategory, setExtraCategory] = useState('')
  const [extraNotes, setExtraNotes] = useState('')
  const [extraReceived, setExtraReceived] = useState(true)

  const isEditing = !!editingIncome

  // Populate form when editing an existing recurring income
  useEffect(() => {
    if (editingIncome) {
      setRecurring({
        name: editingIncome.name,
        amount: String(editingIncome.amount),
        frequency: editingIncome.frequency,
        selectedMonths: editingIncome.selectedMonths || [],
        startDate: editingIncome.startDate,
        endDate: editingIncome.endDate || '',
        paymentWindow: editingIncome.paymentWindow,
        expectedDay: editingIncome.expectedDay ? String(editingIncome.expectedDay) : '',
        notes: editingIncome.notes || ''
      })
      setActiveTab('recurring')
      setOpen(true)
    }
  }, [editingIncome])

  const [error, setError] = useState('')

  const resetForms = () => {
    setRecurring(emptyRecurring)
    setExtraName('')
    setExtraAmount('')
    setExtraDate(getTodayString())
    setExtraCategory('')
    setExtraNotes('')
    setExtraReceived(true)
    setError('')
  }

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) {
      resetForms()
      onEditingChange?.(null)
    }
  }

  const toggleMonth = (m: number) => {
    setRecurring(prev => ({
      ...prev,
      selectedMonths: prev.selectedMonths.includes(m)
        ? prev.selectedMonths.filter(x => x !== m)
        : [...prev.selectedMonths, m].sort((a, b) => a - b)
    }))
  }

  const handleRecurringSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!recurring.name.trim()) { setError('Poné un nombre o cliente.'); return }
    const amount = parseFloat(recurring.amount)
    if (isNaN(amount) || amount <= 0) { setError('El monto mensual tiene que ser mayor a $0.'); return }
    if (recurring.frequency === 'selected-months' && recurring.selectedMonths.length === 0) {
      setError('Elegí al menos un mes en que se cobra.')
      return
    }
    if (recurring.paymentWindow === 'specific-day' && !recurring.expectedDay) {
      setError('Elegí el dia del mes en que se espera cobrar.')
      return
    }

    const input: RecurringIncomeInput = {
      name: recurring.name.trim(),
      amount,
      frequency: recurring.frequency,
      selectedMonths: recurring.frequency === 'selected-months' ? recurring.selectedMonths : undefined,
      startDate: recurring.startDate,
      endDate: recurring.endDate || undefined,
      paymentWindow: recurring.paymentWindow,
      expectedDay: recurring.paymentWindow === 'specific-day' ? parseInt(recurring.expectedDay) || 1 : undefined,
      notes: recurring.notes.trim() || undefined
    }

    if (isEditing && editingIncome) {
      onUpdateRecurring(editingIncome.id, input)
    } else {
      onAddRecurring(input)
    }
    handleOpenChange(false)
  }

  const handleExtraSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!extraName.trim()) { setError('Poné una descripcion para este ingreso.'); return }
    const amount = parseFloat(extraAmount)
    if (isNaN(amount) || amount <= 0) { setError('El monto tiene que ser mayor a $0.'); return }

    onAddExtra({
      name: extraName.trim(),
      amount,
      date: extraDate,
      category: extraCategory.trim() || undefined,
      notes: extraNotes.trim() || undefined,
      received: extraReceived
    })
    handleOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Nuevo ingreso</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[440px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar ingreso recurrente' : 'Nuevo ingreso'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Los meses ya cobrados no se modifican. Los cambios aplican desde ahora en adelante.'
              : 'Un ingreso fijo que se repite cada mes, o un ingreso unico.'}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={isEditing ? 'recurring' : activeTab} onValueChange={(v) => { setActiveTab(v as 'recurring' | 'extra'); setError('') }}>
          {!isEditing && (
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="recurring">Recurrente</TabsTrigger>
              <TabsTrigger value="extra">Extra / Unico</TabsTrigger>
            </TabsList>
          )}

          <TabsContent value="recurring" className="mt-4">
            <form onSubmit={handleRecurringSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="rName">Nombre / cliente</Label>
                <Input
                  id="rName"
                  placeholder="Ej: Sueldo casa de rosa"
                  value={recurring.name}
                  onChange={(e) => setRecurring({ ...recurring, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rAmount">Monto mensual</Label>
                <Input
                  id="rAmount"
                  type="number"
                  placeholder="0"
                  min="0"
                  step="0.01"
                  value={recurring.amount}
                  onChange={(e) => setRecurring({ ...recurring, amount: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Frecuencia</Label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRecurring({ ...recurring, frequency: 'monthly' })}
                    className={cn(
                      'flex-1 rounded-lg border px-3 py-2 text-sm transition-colors',
                      recurring.frequency === 'monthly'
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-border text-muted-foreground hover:bg-secondary/50'
                    )}
                  >
                    Todos los meses
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecurring({ ...recurring, frequency: 'selected-months' })}
                    className={cn(
                      'flex-1 rounded-lg border px-3 py-2 text-sm transition-colors',
                      recurring.frequency === 'selected-months'
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-border text-muted-foreground hover:bg-secondary/50'
                    )}
                  >
                    Meses especificos
                  </button>
                </div>
              </div>

              {recurring.frequency === 'selected-months' && (
                <div className="space-y-2">
                  <Label>Meses en que se cobra</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {MONTH_NAMES.map((name, idx) => {
                      const m = idx + 1
                      const active = recurring.selectedMonths.includes(m)
                      return (
                        <button
                          type="button"
                          key={m}
                          onClick={() => toggleMonth(m)}
                          className={cn(
                            'rounded-md border px-2 py-1.5 text-xs transition-colors',
                            active
                              ? 'border-accent bg-accent/10 text-accent'
                              : 'border-border text-muted-foreground hover:bg-secondary/50'
                          )}
                        >
                          {name.slice(0, 3)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="rStart">Inicia</Label>
                  <Input
                    id="rStart"
                    type="date"
                    value={recurring.startDate}
                    onChange={(e) => setRecurring({ ...recurring, startDate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rEnd">Finaliza (opcional)</Label>
                  <Input
                    id="rEnd"
                    type="date"
                    value={recurring.endDate}
                    onChange={(e) => setRecurring({ ...recurring, endDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rWindow">Se espera cobrar</Label>
                <Select
                  value={recurring.paymentWindow}
                  onValueChange={(v) => setRecurring({ ...recurring, paymentWindow: v as PaymentWindow })}
                >
                  <SelectTrigger id="rWindow">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(PAYMENT_WINDOW_LABELS) as PaymentWindow[]).map((w) => (
                      <SelectItem key={w} value={w}>{PAYMENT_WINDOW_LABELS[w]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {recurring.paymentWindow === 'specific-day' && (
                <div className="space-y-2">
                  <Label htmlFor="rDay">Dia del mes</Label>
                  <Input
                    id="rDay"
                    type="number"
                    min="1"
                    max="31"
                    placeholder="Ej: 5"
                    value={recurring.expectedDay}
                    onChange={(e) => setRecurring({ ...recurring, expectedDay: e.target.value })}
                    required
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="rNotes">Notas (opcional)</Label>
                <Textarea
                  id="rNotes"
                  placeholder="Ej: datos de contacto, condiciones, etc."
                  value={recurring.notes}
                  onChange={(e) => setRecurring({ ...recurring, notes: e.target.value })}
                  rows={2}
                />
              </div>

              {error && <p role="alert" aria-live="polite" className="text-sm text-destructive">{error}</p>}
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => handleOpenChange(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1">
                  {isEditing ? 'Guardar cambios' : 'Crear ingreso'}
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="extra" className="mt-4">
            <form onSubmit={handleExtraSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="eName">Descripcion</Label>
                <Input
                  id="eName"
                  placeholder="Ej: Trabajo freelance"
                  value={extraName}
                  onChange={(e) => setExtraName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eAmount">Monto</Label>
                <Input
                  id="eAmount"
                  type="number"
                  placeholder="0"
                  min="0"
                  step="0.01"
                  value={extraAmount}
                  onChange={(e) => setExtraAmount(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eDate">Fecha</Label>
                <Input
                  id="eDate"
                  type="date"
                  value={extraDate}
                  onChange={(e) => setExtraDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eCategory">Categoria / fuente (opcional)</Label>
                <Input
                  id="eCategory"
                  placeholder="Ej: Freelance, Regalo, Venta"
                  value={extraCategory}
                  onChange={(e) => setExtraCategory(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eNotes">Notas (opcional)</Label>
                <Textarea
                  id="eNotes"
                  value={extraNotes}
                  onChange={(e) => setExtraNotes(e.target.value)}
                  rows={2}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium">Ya lo cobre</p>
                  <p className="text-xs text-muted-foreground">
                    {extraReceived ? 'Se suma al balance disponible' : 'Queda como pendiente de cobro'}
                  </p>
                </div>
                <Switch checked={extraReceived} onCheckedChange={setExtraReceived} />
              </div>

              {error && <p role="alert" aria-live="polite" className="text-sm text-destructive">{error}</p>}
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => handleOpenChange(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1">
                  Guardar
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
