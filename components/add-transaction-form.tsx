'use client'

import React from "react"

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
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

interface AddTransactionFormProps {
  onAddExpense: (expense: {
    category: ExpenseCategory
    paymentMethod: PaymentMethod
    amount: number
    date: string
    description?: string
  }) => void
  onAddIncome: (income: {
    amount: number
    date: string
    type: 'salary' | 'additional'
    description?: string
  }) => void
  onAddSaving: (saving: {
    amount: number
    date: string
    description?: string
  }) => void
  floatingButton?: boolean
}

export function AddTransactionForm({ onAddExpense, onAddIncome, onAddSaving, floatingButton = false }: AddTransactionFormProps) {
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('expense')
  
  // Form states
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<ExpenseCategory>('comida')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mercado-pago')
  const [incomeType, setIncomeType] = useState<'salary' | 'additional'>('salary')

  const resetForm = () => {
    setAmount('')
    setDate(new Date().toISOString().split('T')[0])
    setDescription('')
    setCategory('comida')
    setPaymentMethod('mercado-pago')
    setIncomeType('salary')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) return

    if (activeTab === 'expense') {
      onAddExpense({
        category,
        paymentMethod,
        amount: numAmount,
        date,
        description: description || undefined
      })
    } else if (activeTab === 'income') {
      onAddIncome({
        amount: numAmount,
        date,
        type: incomeType,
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {floatingButton ? (
          <Button size="icon" className="h-14 w-14 rounded-full shadow-lg bg-chart-2 hover:bg-chart-2/90 text-primary-foreground">
            <Plus className="h-6 w-6" />
            <span className="sr-only">Agregar transaccion</span>
          </Button>
        ) : (
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Agregar</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Nueva transaccion</DialogTitle>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="expense">Gasto</TabsTrigger>
            <TabsTrigger value="income">Ingreso</TabsTrigger>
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
                  <SelectTrigger>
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
                  <SelectTrigger>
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

            <TabsContent value="income" className="mt-0 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="incomeType">Tipo de ingreso</Label>
                <Select value={incomeType} onValueChange={(v) => setIncomeType(v as 'salary' | 'additional')}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="salary">Sueldo mensual</SelectItem>
                    <SelectItem value="additional">Ingreso adicional</SelectItem>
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
