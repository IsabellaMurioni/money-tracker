'use client'

import { TrendingUp, TrendingDown, Wallet, PiggyBank, Smartphone } from 'lucide-react'
import { useExpenseData } from '@/hooks/use-expense-data'
import { Header } from '@/components/header'
import { StatCard } from '@/components/stat-card'
import { MonthSelector } from '@/components/month-selector'
import { TransactionList } from '@/components/transaction-list'
import { AddTransactionForm } from '@/components/add-transaction-form'
import { ExpenseChart } from '@/components/expense-chart'
import { PaymentSummary } from '@/components/payment-summary'
import { DebtSection } from '@/components/debt-section'
import { DebugPanel } from '@/components/debug-panel'
import { formatCurrency } from '@/utils/helpers'

export function Dashboard() {
  const {
    data,
    isLoading,
    selectedMonth,
    setSelectedMonth,
    currentMonthData,
    monthlyTotals,
    expensesByCategory,
    expensesByPaymentMethod,
    allTimeTotals,
    totalDebt,
    availableMonths,
    addExpense,
    addIncome,
    addSaving,
    deleteExpense,
    deleteIncome,
    deleteSaving,
    clearAllData,
    addDebt,
    markDebtAsPaid,
    deleteDebt
  } = useExpenseData()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header userName={data?.user.name || 'Isabella'} />
      
      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* Top Bar - Desktop: horizontal, Mobile: centered month only */}
        <div className="mb-6 flex items-center justify-between">
          {/* Month Selector */}
          <div className="flex-1 flex justify-center sm:justify-start">
            <MonthSelector
              selectedMonth={selectedMonth}
              onMonthChange={setSelectedMonth}
              availableMonths={availableMonths}
            />
          </div>
          {/* Add Transaction - Hidden on mobile, shown on desktop */}
          <div className="hidden sm:block">
            <AddTransactionForm
              onAddExpense={addExpense}
              onAddIncome={addIncome}
              onAddSaving={addSaving}
            />
          </div>
        </div>

        {/* Stats Grid */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Balance en Mercado Pago"
            value={formatCurrency(monthlyTotals.balance)}
            subtitle={monthlyTotals.balance >= 0 ? "Disponible" : "Deficit"}
            icon={<Smartphone className="h-5 w-5" />}
            trend={monthlyTotals.balance >= 0 ? 'up' : 'down'}
            variant="balance"
          />
          <StatCard
            title="Ingresos del mes"
            value={formatCurrency(monthlyTotals.totalIncome)}
            icon={<TrendingUp className="h-5 w-5" />}
            trend="up"
          />
          <StatCard
            title="Gastos del mes"
            value={formatCurrency(monthlyTotals.totalExpenses)}
            icon={<TrendingDown className="h-5 w-5" />}
            trend="down"
          />
          <StatCard
            title="Ahorro del mes"
            value={formatCurrency(monthlyTotals.totalSavings)}
            icon={<PiggyBank className="h-5 w-5" />}
          />
        </div>

        {/* Debt Section */}
        <div className="mb-6">
          <DebtSection
            debts={data?.debts || []}
            totalDebt={totalDebt}
            onAddDebt={addDebt}
            onMarkAsPaid={markDebtAsPaid}
            onDeleteDebt={deleteDebt}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Transactions Section */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 text-lg font-semibold">Transacciones recientes</h2>
              <TransactionList
                expenses={currentMonthData?.expenses || []}
                incomes={currentMonthData?.incomes || []}
                savings={currentMonthData?.savings || []}
                onDeleteExpense={deleteExpense}
                onDeleteIncome={deleteIncome}
                onDeleteSaving={deleteSaving}
                emptyMessage="No hay transacciones este mes. Agrega tu primer registro."
              />
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Expense Distribution */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 text-lg font-semibold">Gastos por categoria</h2>
              <ExpenseChart expensesByCategory={expensesByCategory} />
            </div>

            {/* Payment Methods Summary */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 text-lg font-semibold">Por metodo de pago</h2>
              <PaymentSummary expensesByPaymentMethod={expensesByPaymentMethod} />
            </div>

            {/* All Time Stats */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 text-lg font-semibold">Resumen total</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg bg-secondary/30 px-3 py-2">
                  <span className="text-sm text-muted-foreground">Total ingresos</span>
                  <span className="text-sm font-medium text-success">
                    {formatCurrency(allTimeTotals.totalIncome)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-secondary/30 px-3 py-2">
                  <span className="text-sm text-muted-foreground">Total gastos</span>
                  <span className="text-sm font-medium text-destructive">
                    {formatCurrency(allTimeTotals.totalExpenses)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-secondary/30 px-3 py-2">
                  <span className="text-sm text-muted-foreground">Total ahorrado</span>
                  <span className="text-sm font-medium text-chart-1">
                    {formatCurrency(allTimeTotals.totalSavings)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Debug Panel */}
        <div className="mt-6">
          <DebugPanel
            data={data}
            selectedMonth={selectedMonth}
            onClearAllData={clearAllData}
          />
        </div>
      </main>

      {/* Floating Add Button - Mobile only */}
      <div className="fixed bottom-6 right-6 sm:hidden z-50">
        <AddTransactionForm
          onAddExpense={addExpense}
          onAddIncome={addIncome}
          onAddSaving={addSaving}
          floatingButton
        />
      </div>
    </div>
  )
}
