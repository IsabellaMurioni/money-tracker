'use client'

import React, { useState } from 'react'
import { Plus } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ExpenseCategory, PaymentMethod } from '@/types'
import { CATEGORY_LABELS, PAYMENT_METHOD_LABELS } from '@/types'
import { getTodayString } from '@/utils/helpers'

interface AddTransactionFormProps {
  onAddExpense: (expense: {
    category: ExpenseCategory
    paymentMethod: PaymentMethod
    amount: number
    date: string
    description?: string
  }) => void
  onAddSaving: (saving: {
    amount: number
    date: string
    description?: string
  }) => void
  floatingButton?: boolean
  /** Custom trigger element (e.g. a mobile FAB menu item) - overrides
   *  `floatingButton`'s built-in trigger when provided. Same dialog, same
   *  creation flow, just a different way to open it. */
  trigger?: React.ReactNode
  /** Which tab is active when the dialog opens - lets an external trigger
   *  (like a "Agregar gasto" vs "Agregar ahorro" menu item) jump straight
   *  to the right tab instead of always defaulting to "expense". */
  defaultTab?: 'expense' | 'saving'
}

// Income has its own dedicated flow (see IncomeFormDialog) because it needs
// to track expected-vs-received status. This form only covers money that is
// already a done deal: an expense that happened, or money set aside.
export function AddTransactionForm({ onAddExpense, onAddSaving, floatingButton = false, trigger, defaultTab }: AddTransactionFormProps) {
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState(defaultTab ?? 'expense')

  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(getTodayString())
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<ExpenseCategory>('comida')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mercado-pago')
  const [error, setError] = useState('')

  const resetForm = () => {
    setActiveTab(defaultTab ?? 'expense')
    setAmount('')
    setDate(getTodayString())
    setDescription('')
    setCategory('comida')
    setPaymentMethod('mercado-pago')
    setError('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) { setError('El monto tiene que ser mayor a $0.'); return }
    if (!date) { setError('Elegí una fecha.'); return }

    if (activeTab === 'expense') {
      onAddExpense({
        category,
        paymentMethod,
        amount: numAmount,
        date,
        description: description || undefined
      })
    } else {
      onAddSaving({
        amount: numAmount,
        date,
        description: description || undefined
      })
    }

    resetForm()
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm() }}>
      <DialogTrigger asChild>
        {trigger || (floatingButton ? (
          <Button size="icon" className="h-14 w-14 rounded-full shadow-lg bg-chart-2 hover:bg-chart-2/90 text-primary-foreground">
            <Plus className="h-6 w-6" />
            <span className="sr-only">Agregar gasto o ahorro</span>
          </Button>
        ) : (
          <Button variant="outline" className="gap-2">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Gasto / ahorro</span>
          </Button>
        ))}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Nuevo registro</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'expense' | 'saving')} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="expense">Gasto</TabsTrigger>
            <TabsTrigger value="saving">Ahorro</TabsTrigger>
          </TabsList>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Monto</Label>
              <Input
                id="amount"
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
              <Label htmlFor="date">Fecha</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <TabsContent value="expense" className="mt-0 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as ExpenseCategory)}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Seleccionar categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="paymentMethod">Metodo de pago</Label>
                <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
                  <SelectTrigger id="paymentMethod">
                    <SelectValue placeholder="Seleccionar metodo" />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                      <SelectItem key={method} value={method}>
                        {PAYMENT_METHOD_LABELS[method]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            <TabsContent value="saving" className="mt-0">
              {/* No extra fields for savings */}
            </TabsContent>

            <div className="space-y-2">
              <Label htmlFor="description">Descripcion (opcional)</Label>
              <Input
                id="description"
                type="text"
                placeholder="Ej: Almuerzo, libros, etc."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {error && <p role="alert" aria-live="polite" className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" className="flex-1 bg-transparent" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">
                Guardar
              </Button>
            </div>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
