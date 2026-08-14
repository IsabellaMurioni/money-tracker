'use client'

import { useState } from 'react'
import { Plus, TrendingDown, TrendingUp, PiggyBank, Landmark } from 'lucide-react'
import { AddTransactionForm } from '@/components/add-transaction-form'
import { IncomeFormDialog } from '@/components/income-form-dialog'
import { DebtFormDialog } from '@/components/debt-form-dialog'
import type { RecurringIncomeInput, ExtraIncomeInput, DebtInput } from '@/services/storage'
import type { ExpenseCategory, PaymentMethod } from '@/types'
import { cn } from '@/lib/utils'

interface MobileFabProps {
  onAddExpense: (expense: { category: ExpenseCategory; paymentMethod: PaymentMethod; amount: number; date: string; description?: string }) => void
  onAddSaving: (saving: { amount: number; date: string; description?: string }) => void
  onAddRecurringIncome: (input: RecurringIncomeInput) => void
  onUpdateRecurringIncome: (id: string, input: Partial<RecurringIncomeInput>) => void
  onAddExtraIncome: (input: ExtraIncomeInput) => void
  onAddDebt: (input: DebtInput) => void
}

function MenuItemButton({ label, icon, colorClass, onClick }: { label: string; icon: React.ReactNode; colorClass: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="press-scale animate-scale-in flex items-center gap-3 rounded-full border border-border/60 bg-surface-glass py-2 pl-2 pr-4 shadow-lg backdrop-blur-md"
    >
      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', colorClass)}>
        {icon}
      </span>
      <span className="text-nav-label whitespace-nowrap text-foreground">{label}</span>
    </button>
  )
}

// Single speed-dial "+" for quick access to every existing creation flow -
// no new functionality, just a faster mobile path to the same 4 dialogs
// already used elsewhere (Header/Sidebar on desktop). Positioned to float
// just above BottomNav so it never overlaps the nav pill or gets clipped by
// the safe area.
export function MobileFab({
  onAddExpense,
  onAddSaving,
  onAddRecurringIncome,
  onUpdateRecurringIncome,
  onAddExtraIncome,
  onAddDebt
}: MobileFabProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const close = () => setMenuOpen(false)

  return (
    <div className="fixed right-4 z-40 md:hidden" style={{ bottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))' }}>
      {menuOpen && (
        <>
          {/* Tap-outside-to-close backdrop - transparent, just a hit area */}
          <button
            type="button"
            aria-label="Cerrar menu"
            onClick={close}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div className="relative z-50 mb-3 flex flex-col items-end gap-2.5">
            <DebtFormDialog
              onAddDebt={onAddDebt}
              trigger={
                <MenuItemButton
                  label="Nueva deuda"
                  icon={<Landmark className="h-4.5 w-4.5 text-white" />}
                  colorClass="bg-accent"
                  onClick={close}
                />
              }
            />
            <AddTransactionForm
              onAddExpense={onAddExpense}
              onAddSaving={onAddSaving}
              defaultTab="saving"
              trigger={
                <MenuItemButton
                  label="Agregar ahorro"
                  icon={<PiggyBank className="h-4.5 w-4.5 text-white" />}
                  colorClass="bg-chart-1"
                  onClick={close}
                />
              }
            />
            <IncomeFormDialog
              onAddRecurring={onAddRecurringIncome}
              onUpdateRecurring={onUpdateRecurringIncome}
              onAddExtra={onAddExtraIncome}
              trigger={
                <MenuItemButton
                  label="Agregar ingreso"
                  icon={<TrendingUp className="h-4.5 w-4.5 text-white" />}
                  colorClass="bg-success"
                  onClick={close}
                />
              }
            />
            <AddTransactionForm
              onAddExpense={onAddExpense}
              onAddSaving={onAddSaving}
              defaultTab="expense"
              trigger={
                <MenuItemButton
                  label="Agregar gasto"
                  icon={<TrendingDown className="h-4.5 w-4.5 text-white" />}
                  colorClass="bg-destructive"
                  onClick={close}
                />
              }
            />
          </div>
        </>
      )}

      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        aria-label={menuOpen ? 'Cerrar menu de agregar' : 'Agregar'}
        aria-expanded={menuOpen}
        className="press-scale relative z-50 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-glow-md transition-transform duration-fast ease-premium"
      >
        <Plus className={cn('h-6 w-6 transition-transform duration-fast', menuOpen && 'rotate-45')} />
      </button>
    </div>
  )
}
