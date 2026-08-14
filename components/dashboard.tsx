'use client'

import { useState, useEffect } from 'react'
import { ChevronDown, Users } from 'lucide-react'
import { useExpenseData } from '@/hooks/use-expense-data'
import { useAuthUser } from '@/hooks/use-auth-user'
import { Sidebar } from '@/components/sidebar'
import { MobileHeader } from '@/components/mobile-header'
import { BottomNav } from '@/components/bottom-nav'
import { MobileFab } from '@/components/mobile-fab'
import { MobileMoreSheet } from '@/components/mobile-more-sheet'
import { Button } from '@/components/ui/button'
import { MonthSelector } from '@/components/month-selector'
import { TransactionList } from '@/components/transaction-list'
import { AddTransactionForm } from '@/components/add-transaction-form'
import { IncomeFormDialog } from '@/components/income-form-dialog'
import { FixedIncomeCards } from '@/components/fixed-income-cards'
import { MonthlyIncomeOverview } from '@/components/monthly-income-overview'
import { SavingsPanel } from '@/components/savings-panel'
import { IncomeSection } from '@/components/income-section'
import { DebtsSection } from '@/components/debts-section'
import { AlertsBanner } from '@/components/alerts-banner'
import { ExpenseChart } from '@/components/expense-chart'
import { PaymentSummary } from '@/components/payment-summary'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { SECTION_NAV_ITEMS, DEFAULT_SECTION, type SectionKey } from '@/lib/sections'
import { formatCurrency } from '@/utils/helpers'
import { cn } from '@/lib/utils'

// Secondary, drill-down content (recurring-source management) lives in this -
// collapsed by default so the Ingresos section stays scannable, but still
// one tap away.
function CollapsibleSection({
  title,
  count,
  icon,
  defaultOpen = false,
  children
}: {
  title: string
  count?: number
  icon: React.ReactNode
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-xl border border-border bg-card overflow-hidden">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 p-4 sm:p-5 text-left transition-colors hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <span className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
            {icon}
          </span>
          <span className="text-base font-semibold">
            {title}
            {typeof count === 'number' && <span className="ml-1.5 font-normal text-muted-foreground">({count})</span>}
          </span>
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="border-t border-border p-4 sm:p-5">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function Dashboard() {
  const { user, logout } = useAuthUser()
  // Shared "Mas" sheet state (see mobile-more-sheet.tsx) - opened either from
  // MobileHeader's account button or BottomNav's "Mas" tab, so both surfaces
  // trigger the exact same menu instead of two divergent ones.
  const [moreOpen, setMoreOpen] = useState(false)

  // Which top-level section is showing - see lib/sections.ts. Each section
  // renders EXCLUSIVELY (no other section's content is mounted alongside
  // it), driven by Sidebar (desktop) / BottomNav + MobileMoreSheet (mobile).
  // Deliberately client state, not a route: this stays a single-page app
  // (no /ingresos, /gastos, etc. routes), consistent with how every dialog/
  // creation flow here already works against one authenticated app shell.
  const [activeSection, setActiveSection] = useState<SectionKey>(DEFAULT_SECTION)

  // Switching sections should feel like moving to a new page, not scrolling
  // within the old one - reset scroll position on every switch (content
  // fades in below instead of animating the scroll itself, see
  // animate-fade-in on the section wrapper).
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [activeSection])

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
    totalDebtRemaining,
    monthIncomeInstances,
    pendingIncomeThisMonth,
    overdueIncomeInstances,
    overdueInstallments,
    upcomingInstallments,
    installmentsForMonth,
    debtsWithProgress,
    recurringIncomes,
    addExpense,
    deleteExpense,
    editExpense,
    addSaving,
    deleteSaving,
    editSaving,
    refresh,
    addRecurringIncome,
    updateRecurringIncome,
    setRecurringIncomeActive,
    deleteRecurringIncome,
    addExtraIncome,
    markIncomeReceived,
    unmarkIncomeReceived,
    deleteIncomeInstance,
    editIncomeInstance,
    addDebt,
    editDebt,
    deleteDebt,
    addInstallment,
    deleteInstallment,
    markInstallmentPaid,
    unmarkInstallmentPaid,
    editInstallment
  } = useExpenseData(user?.id ?? null, user?.email ?? 'Usuario')

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    )
  }

  // Loading finished but data never arrived - a real failure, not "still
  // working". Show something actionable instead of hanging on a spinner
  // forever (see services/remoteStorage.ts for the retry/non-fatal-profile
  // handling this is the last line of defense for).
  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-sm text-muted-foreground">No se pudieron cargar tus datos. Revisa tu conexion e intenta de nuevo.</p>
        <Button onClick={refresh}>Reintentar</Button>
      </div>
    )
  }

  const receivedIncomeThisMonth = monthIncomeInstances.filter(i => i.status === 'received')
  const paidInstallmentsThisMonth = installmentsForMonth
    .filter(i => i.status === 'paid' || i.status === 'partial')
    .map(i => ({ ...i, debtName: data.debts.find(d => d.id === i.debtId)?.name || 'Deuda' }))
  const transactionCount = (currentMonthData?.expenses.length || 0) + (currentMonthData?.savings.length || 0) +
    receivedIncomeThisMonth.length + paidInstallmentsThisMonth.length

  const activeNavItem = SECTION_NAV_ITEMS.find((item) => item.key === activeSection)

  return (
    <div className="min-h-screen bg-background md:flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        userName={data.user.name}
        userEmail={user?.email}
        onLogout={logout}
      />

      <div className="min-w-0 flex-1">
        <MobileHeader
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          onAccountTap={() => setMoreOpen(true)}
        />

        {/* Bottom padding clears the floating BottomNav (~64px pill + 12px
            margin) plus the iPhone home-indicator safe area, so the last
            section's content is never trapped behind it. Desktop has no
            bottom nav, so it keeps the original py-8. */}
        <main className="mx-auto max-w-6xl px-4 py-6 pb-[calc(7rem+env(safe-area-inset-bottom,0px))] md:px-8 md:py-8 md:pb-8">
          {/* Section identity + month context for every section EXCEPT
              Balance, which already has its own large decorative month
              heading and full MonthSelector built in below. Every other
              section relies on this compact selector for month-switching
              (desktop only - mobile already has one in MobileHeader). */}
          {activeSection !== 'balance' && activeNavItem && (
            <div className="mb-5 flex items-center justify-between gap-3">
              <h1 className="text-page-title">{activeNavItem.label}</h1>
              <div className="hidden md:block">
                <MonthSelector selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} compact />
              </div>
            </div>
          )}

          {/* key={activeSection} remounts on every switch, so animate-fade-in
              replays and internal component state (e.g. a Collapsible's open
              state) resets to its default instead of leaking between sections. */}
          <div key={activeSection} className="animate-fade-in space-y-6">
            {activeSection === 'balance' && (
              <>
                {/* Visually-hidden h1 - since Header (the component that used
                    to render the app's one h1) was retired in favor of
                    Sidebar/MobileHeader (neither renders one), the page
                    currently has no h1 at all. Scoped fix here only (Balance
                    is the default/home section); the same gap likely exists
                    for the other sections too and is worth a dedicated pass. */}
                <h1 className="sr-only">Balance</h1>

                {/* Header: month (LEFT, context) + quick-add actions (RIGHT),
                    one connected row - not a centered hero and not a
                    disconnected toolbar. md:flex (not sm:flex) - matches
                    Sidebar/BottomNav's shared md breakpoint exactly, so
                    there's no width range where both these AND the mobile
                    FAB are visible. */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <MonthSelector selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
                  <div className="hidden items-center gap-2 md:flex">
                    <AddTransactionForm onAddExpense={addExpense} onAddSaving={addSaving} />
                    <IncomeFormDialog
                      onAddRecurring={addRecurringIncome}
                      onUpdateRecurring={updateRecurringIncome}
                      onAddExtra={addExtraIncome}
                    />
                  </div>
                </div>

                {/* key={selectedMonth} refreshes every month-scoped piece
                    together with one gentle fade when the month changes. */}
                <div key={selectedMonth} className="animate-fade-in space-y-6">
                  {/* Balance del mes - the dominant element on the page.
                      Left-aligned, uses the available width, no card border
                      or decorative glow competing with the number itself -
                      typography alone carries the hierarchy. */}
                  <div>
                    <p className="text-label">Balance del mes</p>
                    <p
                      className={cn(
                        'mt-1 text-5xl font-bold leading-none tracking-tight tabular-nums sm:text-6xl lg:text-7xl',
                        monthlyTotals.balance < 0 && 'text-destructive'
                      )}
                    >
                      {formatCurrency(monthlyTotals.balance)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {monthlyTotals.balance >= 0 ? 'Disponible este mes' : 'Deficit este mes'}
                    </p>

                    {/* Ingresos/Gastos - a quick, honest comparison right
                        under the headline number. Ingresos here is RECEIVED
                        income (not expected) deliberately - that's the exact
                        figure Balance del mes itself is built from (see
                        calculateMonthlyTotals in services/storage.ts), so
                        these two numbers always reconcile with the balance
                        above them instead of implying a different total. */}
                    <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-border pt-5">
                      <div>
                        <p className="text-label">Ingresos</p>
                        <p className="text-financial-secondary mt-0.5">{formatCurrency(monthlyTotals.receivedIncome)}</p>
                      </div>
                      <div>
                        <p className="text-label">Gastos</p>
                        <p className="text-financial-secondary mt-0.5">{formatCurrency(monthlyTotals.totalExpenses)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Ingresos fijos - priority #3, one of the app's core
                      features (see MonthlyIncomeOverview for the four cards). */}
                  <MonthlyIncomeOverview monthIncomeInstances={monthIncomeInstances} onMarkReceived={markIncomeReceived} />

                  {/* Atencion - priority #5 ("what needs my attention"),
                      after the user has already seen balance + income.
                      Cross-domain (income + debt alerts together) on purpose
                      - this is the one overview surface allowed to summarize
                      across sections; every other section stays single-domain. */}
                  <AlertsBanner
                    pendingIncomeThisMonth={pendingIncomeThisMonth}
                    overdueIncomeInstances={overdueIncomeInstances}
                    overdueInstallments={overdueInstallments}
                    upcomingInstallments={upcomingInstallments}
                  />

                  {/* Secondary financial information - Ahorros and Deudas
                      pendientes still deserve a place on Balance, but
                      deliberately typographic (not cards) and visually
                      quiet, well below the primary Balance/Ingresos flow.
                      Deudas pendientes stays neutral-colored here (not red) -
                      it's the running total, not an overdue warning; the
                      Atencion banner above already owns actual warnings. */}
                  <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-border pt-5">
                    <div>
                      <p className="text-label">Ahorros</p>
                      <p className="mt-0.5 text-lg font-semibold tabular-nums">{formatCurrency(monthlyTotals.totalSavings)}</p>
                    </div>
                    <div>
                      <p className="text-label">Deudas pendientes</p>
                      <p className="mt-0.5 text-lg font-semibold tabular-nums">{formatCurrency(totalDebtRemaining)}</p>
                    </div>
                  </div>
                </div>

                {/* All-time totals - a general "how am I doing overall" digest,
                    same reasoning as AlertsBanner for why this lives on the
                    overview page rather than being split into Ingresos/
                    Gastos/Ahorros (it would leak cross-section info there).
                    Not re-keyed to selectedMonth - it's all-time, not
                    month-scoped, so it doesn't refresh on month change. */}
                <div className="rounded-2xl border border-border bg-card/60 p-5 sm:p-6">
                  <h2 className="text-label mb-4">Resumen historico</h2>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between rounded-lg bg-secondary/30 px-3 py-2">
                      <span className="text-sm text-muted-foreground">Total cobrado</span>
                      <span className="text-sm font-medium text-success">{formatCurrency(allTimeTotals.totalIncome)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-secondary/30 px-3 py-2">
                      <span className="text-sm text-muted-foreground">Total gastos</span>
                      <span className="text-sm font-medium text-destructive">{formatCurrency(allTimeTotals.totalExpenses)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-secondary/30 px-3 py-2">
                      <span className="text-sm text-muted-foreground">Total ahorrado</span>
                      <span className="text-sm font-medium text-chart-1">{formatCurrency(allTimeTotals.totalSavings)}</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeSection === 'income' && (
              <>
                {/* Ingresos fijos - HIGH PRIORITY, always visible. */}
                <FixedIncomeCards
                  monthIncomeInstances={monthIncomeInstances}
                  onMarkReceived={markIncomeReceived}
                  onUnmark={unmarkIncomeReceived}
                  onDeleteInstance={deleteIncomeInstance}
                  onEditInstance={editIncomeInstance}
                />
                {/* Recurring-source management - administrative, not "how am
                    I doing" info, so it stays collapsed by default even
                    though it now lives inside the Ingresos section itself. */}
                <CollapsibleSection title="Fuentes de ingreso recurrentes" count={recurringIncomes.length} icon={<Users className="h-4 w-4" />}>
                  <IncomeSection
                    recurringIncomes={recurringIncomes}
                    onAddRecurring={addRecurringIncome}
                    onUpdateRecurring={updateRecurringIncome}
                    onSetActive={setRecurringIncomeActive}
                    onDeleteRecurring={deleteRecurringIncome}
                    onAddExtra={addExtraIncome}
                  />
                </CollapsibleSection>
              </>
            )}

            {activeSection === 'expenses' && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-5 transition-colors duration-base hover:border-muted-foreground/30">
                  <h2 className="text-card-title mb-4">Gastos por categoria</h2>
                  <ExpenseChart expensesByCategory={expensesByCategory} />
                </div>
                <div className="rounded-xl border border-border bg-card p-5 transition-colors duration-base hover:border-muted-foreground/30">
                  <h2 className="text-card-title mb-4">Por metodo de pago</h2>
                  <PaymentSummary expensesByPaymentMethod={expensesByPaymentMethod} />
                </div>
              </div>
            )}

            {activeSection === 'savings' && (
              <SavingsPanel
                savingsThisMonth={currentMonthData?.savings || []}
                totalThisMonth={monthlyTotals.totalSavings}
                totalAllTime={allTimeTotals.totalSavings}
                onEditSaving={editSaving}
                onDeleteSaving={deleteSaving}
              />
            )}

            {activeSection === 'debts' && (
              <DebtsSection
                debtsWithProgress={debtsWithProgress}
                totalDebtRemaining={totalDebtRemaining}
                onAddDebt={addDebt}
                onEditDebt={editDebt}
                onDeleteDebt={deleteDebt}
                onAddInstallment={addInstallment}
                onDeleteInstallment={deleteInstallment}
                onMarkInstallmentPaid={markInstallmentPaid}
                onUnmarkInstallmentPaid={unmarkInstallmentPaid}
                onEditInstallment={editInstallment}
              />
            )}

            {activeSection === 'transactions' && (
              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="text-card-title mb-4">
                  Transacciones
                  {transactionCount > 0 && <span className="ml-1.5 font-normal text-muted-foreground">({transactionCount})</span>}
                </h2>
                <TransactionList
                  expenses={currentMonthData?.expenses || []}
                  savings={currentMonthData?.savings || []}
                  receivedIncome={receivedIncomeThisMonth}
                  paidInstallments={paidInstallmentsThisMonth}
                  onDeleteExpense={deleteExpense}
                  onEditExpense={editExpense}
                  onDeleteSaving={deleteSaving}
                  onEditSaving={editSaving}
                  onUnmarkIncome={unmarkIncomeReceived}
                  onUnmarkInstallment={unmarkInstallmentPaid}
                  emptyMessage="No hay transacciones este mes."
                />
              </div>
            )}
          </div>
        </main>

        {/* Mobile-only app-like chrome: floating bottom nav + speed-dial add
            button + the shared "Mas"/account sheet. All md:hidden, all reuse
            the exact same handlers/dialogs the desktop experience uses. */}
        <BottomNav activeSection={activeSection} onSelectSection={setActiveSection} onMoreClick={() => setMoreOpen(true)} />
        <MobileFab
          onAddExpense={addExpense}
          onAddSaving={addSaving}
          onAddRecurringIncome={addRecurringIncome}
          onUpdateRecurringIncome={updateRecurringIncome}
          onAddExtraIncome={addExtraIncome}
          onAddDebt={addDebt}
        />
        <MobileMoreSheet
          open={moreOpen}
          onOpenChange={setMoreOpen}
          onSelectSection={setActiveSection}
          userEmail={user?.email}
          onLogout={logout}
        />
      </div>
    </div>
  )
}
