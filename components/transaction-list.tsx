'use client'

import React from "react"

import { Trash2, GraduationCap, Utensils, ShoppingBag, PartyPopper, CreditCard, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Expense, Income, Saving, ExpenseCategory, PaymentMethod } from '@/types'
import { CATEGORY_LABELS, PAYMENT_METHOD_LABELS } from '@/types'
import { formatCurrency, formatDate } from '@/utils/helpers'
import { cn } from '@/lib/utils'

const CATEGORY_ICONS: Record<ExpenseCategory, React.ReactNode> = {
  'facultad': <GraduationCap className="h-4 w-4" />,
  'comida': <Utensils className="h-4 w-4" />,
  'gastos-extra': <ShoppingBag className="h-4 w-4" />,
  'salidas': <PartyPopper className="h-4 w-4" />
}

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'facultad': 'bg-chart-1/20 text-chart-1',
  'comida': 'bg-chart-2/20 text-chart-2',
  'gastos-extra': 'bg-chart-3/20 text-chart-3',
  'salidas': 'bg-chart-4/20 text-chart-4'
}

const PAYMENT_BADGE_STYLES: Record<PaymentMethod, string> = {
  'mercado-pago': 'bg-chart-2/10 text-chart-2',
  'visa': 'bg-chart-1/10 text-chart-1'
}

const PAYMENT_ICONS: Record<PaymentMethod, React.ReactNode> = {
  'mercado-pago': <Smartphone className="h-3 w-3" />,
  'visa': <CreditCard className="h-3 w-3" />
}

interface TransactionListProps {
  expenses?: Expense[]
  incomes?: Income[]
  savings?: Saving[]
  onDeleteExpense?: (id: string) => void
  onDeleteIncome?: (id: string) => void
  onDeleteSaving?: (id: string) => void
  emptyMessage?: string
}

export function TransactionList({
  expenses = [],
  incomes = [],
  savings = [],
  onDeleteExpense,
  onDeleteIncome,
  onDeleteSaving,
  emptyMessage = "No hay transacciones"
}: TransactionListProps) {
  // Combine and sort all transactions by date (newest first)
  const transactions = [
    ...expenses.map(e => ({ ...e, transactionType: 'expense' as const })),
    ...incomes.map(i => ({ ...i, transactionType: 'income' as const })),
    ...savings.map(s => ({ ...s, transactionType: 'saving' as const }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {transactions.map((transaction) => {
        if (transaction.transactionType === 'expense') {
          const expense = transaction as Expense & { transactionType: 'expense' }
          return (
            <div
              key={expense.id}
              className="group flex items-center justify-between rounded-lg border border-border bg-secondary/30 p-3 transition-all hover:bg-secondary/50"
            >
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <div className={cn("rounded-lg p-2 shrink-0", CATEGORY_COLORS[expense.category])}>
                  {CATEGORY_ICONS[expense.category]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                    <p className="text-sm font-medium truncate">{CATEGORY_LABELS[expense.category]}</p>
                    {expense.paymentMethod && (
                      <span className={cn(
                        "inline-flex items-center gap-0.5 sm:gap-1 rounded px-1 sm:px-1.5 py-0.5 text-[10px] sm:text-xs shrink-0",
                        PAYMENT_BADGE_STYLES[expense.paymentMethod]
                      )}>
                        {PAYMENT_ICONS[expense.paymentMethod]}
                        <span className="hidden xs:inline sm:inline">{PAYMENT_METHOD_LABELS[expense.paymentMethod]}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {expense.description || formatDate(expense.date)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-destructive">
                  -{formatCurrency(expense.amount)}
                </span>
                {onDeleteExpense && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDeleteExpense(expense.id)}
                    className="h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Eliminar gasto</span>
                  </Button>
                )}
              </div>
            </div>
          )
        }

        if (transaction.transactionType === 'income') {
          const income = transaction as Income & { transactionType: 'income' }
          return (
            <div
              key={income.id}
              className="group flex items-center justify-between rounded-lg border border-border bg-secondary/30 p-3 transition-all hover:bg-secondary/50"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-success/20 p-2 text-success">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {income.type === 'salary' ? 'Sueldo' : 'Ingreso adicional'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {income.description || formatDate(income.date)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-success">
                  +{formatCurrency(income.amount)}
                </span>
                {onDeleteIncome && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDeleteIncome(income.id)}
                    className="h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Eliminar ingreso</span>
                  </Button>
                )}
              </div>
            </div>
          )
        }

        // Saving
        const saving = transaction as Saving & { transactionType: 'saving' }
        return (
          <div
            key={saving.id}
            className="group flex items-center justify-between rounded-lg border border-border bg-secondary/30 p-3 transition-all hover:bg-secondary/50"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-chart-1/20 p-2 text-chart-1">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium">Ahorro</p>
                <p className="text-xs text-muted-foreground">
                  {saving.description || formatDate(saving.date)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-chart-1">
                {formatCurrency(saving.amount)}
              </span>
              {onDeleteSaving && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDeleteSaving(saving.id)}
                  className="h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Eliminar ahorro</span>
                </Button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
