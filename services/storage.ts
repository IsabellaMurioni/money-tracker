import type {
  AppData,
  Expense,
  Saving,
  MonthlyData,
  Debt,
  DebtInstallment,
  RecurringIncome,
  MonthlyIncomeInstance,
  ExpenseCategory,
  PaymentMethod,
  PaymentWindow
} from '@/types'
import {
  generateId,
  getMonthFromDate,
  computeExpectedDate,
  getPaymentWindowLabel,
  compareMonthKeys,
  getMonthNumber,
  getTodayString,
  shiftDateByMonths
} from '@/utils/helpers'

// ============================================================================
// MONTHLY DATA (expenses / savings) HELPERS
// ============================================================================

function getOrCreateMonthlyData(data: AppData, month: string): MonthlyData {
  let monthData = data.monthlyData.find(m => m.month === month)
  if (!monthData) {
    monthData = { month, expenses: [], savings: [] }
    data.monthlyData.push(monthData)
    data.monthlyData.sort((a, b) => b.month.localeCompare(a.month))
  }
  return monthData
}

// `id` is optional and defaults to a fresh generateId() - but callers that
// need to know the id BEFORE calling this (e.g. to also persist the exact
// same record remotely, safely, outside of a React state updater - see
// hooks/use-expense-data.ts) can pass one in. This makes the function
// idempotent for a given id: calling it twice with the same id and inputs
// produces the same record, which matters because React Strict Mode
// deliberately double-invokes functions passed to setState in development.
export function addExpense(data: AppData, expense: Omit<Expense, 'id' | 'month'>, id: string = generateId()): AppData {
  const month = getMonthFromDate(expense.date)
  const newData: AppData = { ...data, monthlyData: data.monthlyData.map(m => ({ ...m })) }
  const monthData = getOrCreateMonthlyData(newData, month)
  monthData.expenses = [...monthData.expenses, { ...expense, id, month }]
  return newData
}

export function deleteExpense(data: AppData, expenseId: string): AppData {
  const newData: AppData = {
    ...data,
    monthlyData: data.monthlyData.map(m => ({ ...m, expenses: m.expenses.filter(e => e.id !== expenseId) }))
  }
  return newData
}

// Edits an existing expense in place - never creates a duplicate. If the
// date changes to a different month, the record moves to that month's
// bucket (its id and history stay the same either way).
export function editExpense(
  data: AppData,
  expenseId: string,
  updates: { category?: ExpenseCategory; paymentMethod?: PaymentMethod; amount?: number; date?: string; description?: string }
): AppData {
  const existing = data.monthlyData.flatMap(m => m.expenses).find(e => e.id === expenseId)
  if (!existing) return data

  const updated: Expense = { ...existing, ...updates }
  updated.month = getMonthFromDate(updated.date)

  const newData: AppData = {
    ...data,
    monthlyData: data.monthlyData.map(m => ({ ...m, expenses: m.expenses.filter(e => e.id !== expenseId) }))
  }
  const monthData = getOrCreateMonthlyData(newData, updated.month)
  monthData.expenses = [...monthData.expenses, updated]
  return newData
}

export function addSaving(data: AppData, saving: Omit<Saving, 'id' | 'month'>, id: string = generateId()): AppData {
  const month = getMonthFromDate(saving.date)
  const newData: AppData = { ...data, monthlyData: data.monthlyData.map(m => ({ ...m })) }
  const monthData = getOrCreateMonthlyData(newData, month)
  monthData.savings = [...monthData.savings, { ...saving, id, month }]
  return newData
}

export function deleteSaving(data: AppData, savingId: string): AppData {
  const newData: AppData = {
    ...data,
    monthlyData: data.monthlyData.map(m => ({ ...m, savings: m.savings.filter(s => s.id !== savingId) }))
  }
  return newData
}

// Edits an existing saving in place - same move-between-months behavior as editExpense.
export function editSaving(
  data: AppData,
  savingId: string,
  updates: { amount?: number; date?: string; description?: string }
): AppData {
  const existing = data.monthlyData.flatMap(m => m.savings).find(s => s.id === savingId)
  if (!existing) return data

  const updated: Saving = { ...existing, ...updates }
  updated.month = getMonthFromDate(updated.date)

  const newData: AppData = {
    ...data,
    monthlyData: data.monthlyData.map(m => ({ ...m, savings: m.savings.filter(s => s.id !== savingId) }))
  }
  const monthData = getOrCreateMonthlyData(newData, updated.month)
  monthData.savings = [...monthData.savings, updated]
  return newData
}

// ============================================================================
// RECURRING INCOME
// ============================================================================

export interface RecurringIncomeInput {
  name: string
  amount: number
  frequency: 'monthly' | 'selected-months'
  selectedMonths?: number[]
  startDate: string
  endDate?: string
  paymentWindow: PaymentWindow
  expectedDay?: number
  notes?: string
}

export function addRecurringIncome(
  data: AppData,
  input: RecurringIncomeInput,
  id: string = generateId(),
  createdAt: string = new Date().toISOString()
): AppData {
  const newIncome: RecurringIncome = {
    id,
    active: true,
    createdAt,
    ...input
  }
  const newData: AppData = { ...data, recurringIncomes: [...data.recurringIncomes, newIncome] }
  return newData
}

export function updateRecurringIncome(data: AppData, id: string, input: Partial<RecurringIncomeInput>): AppData {
  const newData: AppData = {
    ...data,
    recurringIncomes: data.recurringIncomes.map(r => r.id === id ? { ...r, ...input } : r)
  }
  return newData
}

export function setRecurringIncomeActive(data: AppData, id: string, active: boolean): AppData {
  const newData: AppData = {
    ...data,
    recurringIncomes: data.recurringIncomes.map(r => r.id === id ? { ...r, active } : r)
  }
  return newData
}

export function deleteRecurringIncome(data: AppData, id: string): AppData {
  // Keep already-generated instances (history), just remove the definition
  // so it stops generating future months.
  const newData: AppData = {
    ...data,
    recurringIncomes: data.recurringIncomes.filter(r => r.id !== id)
  }
  return newData
}

function recurringIncomeAppliesToMonth(r: RecurringIncome, month: string): boolean {
  const startMonth = getMonthFromDate(r.startDate)
  if (compareMonthKeys(month, startMonth) < 0) return false
  if (r.endDate && compareMonthKeys(month, getMonthFromDate(r.endDate)) > 0) return false
  if (r.frequency === 'monthly') return true
  return (r.selectedMonths || []).includes(getMonthNumber(month))
}

// Idempotent: creates missing income instances for the given month from all
// active recurring incomes that apply to it. Never touches existing
// instances, so marking one as received (or editing the recurring config
// later) never rewrites history.
export function ensureInstancesForMonth(data: AppData, month: string): AppData {
  const existingKeys = new Set(
    data.incomeInstances.filter(i => i.month === month && i.recurringIncomeId).map(i => i.recurringIncomeId)
  )

  const toCreate: MonthlyIncomeInstance[] = []
  for (const r of data.recurringIncomes) {
    if (!r.active) continue
    if (existingKeys.has(r.id)) continue
    if (!recurringIncomeAppliesToMonth(r, month)) continue

    toCreate.push({
      id: generateId(),
      recurringIncomeId: r.id,
      month,
      name: r.name,
      expectedAmount: r.amount,
      expectedDate: computeExpectedDate(month, r.paymentWindow, r.expectedDay),
      paymentWindowLabel: getPaymentWindowLabel(r.paymentWindow, r.expectedDay),
      status: 'pending'
    })
  }

  if (toCreate.length === 0) return data

  const newData: AppData = { ...data, incomeInstances: [...data.incomeInstances, ...toCreate] }
  return newData
}

// Generate instances for a small window of months around the given one, so
// switching months (or opening a future/past month) always shows accurate
// expected income without extra clicks.
export function ensureInstancesAround(data: AppData, month: string, before = 1, after = 3): AppData {
  let result = data
  for (let i = -before; i <= after; i++) {
    const target = shiftDateByMonths(`${month}-01`, i).slice(0, 7)
    result = ensureInstancesForMonth(result, target)
  }
  return result
}

// ============================================================================
// INCOME INSTANCES (mark received, extra income, edits)
// ============================================================================

export interface ExtraIncomeInput {
  name: string
  amount: number
  date: string
  category?: string
  notes?: string
  received: boolean
}

export function addExtraIncome(data: AppData, input: ExtraIncomeInput, id: string = generateId()): AppData {
  const month = getMonthFromDate(input.date)
  const instance: MonthlyIncomeInstance = {
    id,
    month,
    name: input.name,
    expectedAmount: input.amount,
    expectedDate: input.date,
    paymentWindowLabel: 'Ingreso extra',
    category: input.category,
    notes: input.notes,
    isExtra: true,
    status: input.received ? 'received' : 'pending',
    ...(input.received ? { receivedDate: input.date, receivedAmount: input.amount } : {})
  }
  const newData: AppData = { ...data, incomeInstances: [...data.incomeInstances, instance] }
  return newData
}

export interface MarkReceivedInput {
  receivedDate?: string
  receivedAmount?: number
  paymentMethod?: PaymentMethod | string
  notes?: string
}

export function markIncomeReceived(data: AppData, instanceId: string, input: MarkReceivedInput = {}): AppData {
  const newData: AppData = {
    ...data,
    incomeInstances: data.incomeInstances.map(i => i.id === instanceId ? {
      ...i,
      status: 'received',
      receivedDate: input.receivedDate || getTodayString(),
      receivedAmount: input.receivedAmount ?? i.expectedAmount,
      paymentMethod: input.paymentMethod,
      notes: input.notes ?? i.notes
    } : i)
  }
  return newData
}

export function unmarkIncomeReceived(data: AppData, instanceId: string): AppData {
  const newData: AppData = {
    ...data,
    incomeInstances: data.incomeInstances.map(i => i.id === instanceId ? {
      ...i,
      status: 'pending',
      receivedDate: undefined,
      receivedAmount: undefined,
      paymentMethod: undefined
    } : i)
  }
  return newData
}

export function deleteIncomeInstance(data: AppData, instanceId: string): AppData {
  const newData: AppData = { ...data, incomeInstances: data.incomeInstances.filter(i => i.id !== instanceId) }
  return newData
}

export function editIncomeInstance(
  data: AppData,
  instanceId: string,
  updates: {
    name?: string
    expectedAmount?: number
    expectedDate?: string
    category?: string
    notes?: string
    // Only meaningful once already marked received - lets you correct the
    // actual payment details without unmarking and re-marking.
    receivedAmount?: number
    receivedDate?: string
    paymentMethod?: PaymentMethod | string
  }
): AppData {
  const newData: AppData = {
    ...data,
    incomeInstances: data.incomeInstances.map(i => i.id === instanceId ? { ...i, ...updates } : i)
  }
  return newData
}

// ============================================================================
// DEBTS
// ============================================================================

export interface DebtInstallmentInput {
  month: string
  dueDate: string
  amount: number
}

export interface DebtInput {
  name: string
  totalAmount: number
  notes?: string
  installments: DebtInstallmentInput[]
}

export function addDebt(
  data: AppData,
  input: DebtInput,
  debtId: string = generateId(),
  installmentIds: string[] = input.installments.map(() => generateId()),
  now: string = new Date().toISOString()
): AppData {
  const debt: Debt = {
    id: debtId,
    name: input.name,
    totalAmount: input.totalAmount,
    notes: input.notes,
    status: 'active',
    createdAt: now
  }

  // Installments are user-defined, not auto-split - sort by due date so
  // "Cuota 1" is always chronologically first regardless of entry order.
  // installmentIds is paired with input.installments by original array
  // index (not the post-sort order) so a caller who pre-generated ids can
  // reliably know which id maps to which installment it typed in.
  const withIds = input.installments.map((inst, idx) => ({ ...inst, id: installmentIds[idx] ?? generateId() }))
  const sorted = withIds.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const installments: DebtInstallment[] = sorted.map((inst, idx) => ({
    id: inst.id,
    debtId,
    installmentNumber: idx + 1,
    month: inst.month,
    dueDate: inst.dueDate,
    amount: inst.amount,
    status: 'pending',
    createdAt: now,
    updatedAt: now
  }))

  const newData: AppData = {
    ...data,
    debts: [...data.debts, debt],
    installments: [...data.installments, ...installments]
  }
  return newData
}

export function editDebt(data: AppData, debtId: string, updates: { name?: string; totalAmount?: number; notes?: string }): AppData {
  const newData: AppData = {
    ...data,
    debts: data.debts.map(d => d.id === debtId ? { ...d, ...updates } : d)
  }
  return newData
}

export function deleteDebt(data: AppData, debtId: string): AppData {
  const newData: AppData = {
    ...data,
    debts: data.debts.filter(d => d.id !== debtId),
    installments: data.installments.filter(i => i.debtId !== debtId)
  }
  return newData
}

// Adds one installment to an existing debt (renumbers by due-date order so
// "Cuota N" labels stay chronological even when inserted in the middle).
export function addInstallment(
  data: AppData,
  debtId: string,
  input: DebtInstallmentInput,
  id: string = generateId(),
  now: string = new Date().toISOString()
): AppData {
  const newInstallment: DebtInstallment = {
    id,
    debtId,
    installmentNumber: 0, // reassigned below
    month: input.month,
    dueDate: input.dueDate,
    amount: input.amount,
    status: 'pending',
    createdAt: now,
    updatedAt: now
  }

  const forDebt = [...data.installments.filter(i => i.debtId === debtId), newInstallment]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((i, idx) => ({ ...i, installmentNumber: idx + 1 }))

  const newData: AppData = {
    ...data,
    installments: [...data.installments.filter(i => i.debtId !== debtId), ...forDebt]
  }
  return recomputeDebtStatus(newData, debtId)
}

export function deleteInstallment(data: AppData, installmentId: string): AppData {
  const installment = data.installments.find(i => i.id === installmentId)
  if (!installment) return data

  const remaining = data.installments
    .filter(i => i.debtId === installment.debtId && i.id !== installmentId)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((i, idx) => ({ ...i, installmentNumber: idx + 1 }))

  const newData: AppData = {
    ...data,
    installments: [...data.installments.filter(i => i.debtId !== installment.debtId), ...remaining]
  }
  return recomputeDebtStatus(newData, installment.debtId)
}

function recomputeDebtStatus(data: AppData, debtId: string): AppData {
  const installments = data.installments.filter(i => i.debtId === debtId)
  const allPaid = installments.length > 0 && installments.every(i => i.status === 'paid')
  const newData: AppData = {
    ...data,
    debts: data.debts.map(d => d.id === debtId ? { ...d, status: allPaid ? 'completed' : 'active' } : d)
  }
  return newData
}

export interface MarkInstallmentPaidInput {
  /** amount actually paid now. Defaults to the full remaining balance
   *  (amount - already paid), i.e. a full payment. A smaller amount marks
   *  the installment as 'partial' instead of 'paid'. */
  amount?: number
  paidDate?: string
  paymentMethod?: PaymentMethod | string
  notes?: string
}

// Records a payment against an installment. Supports partial payments: if
// the amount paid doesn't cover the remaining balance, status becomes
// 'partial' and paidAmount accumulates across calls until it's fully paid.
export function markInstallmentPaid(data: AppData, installmentId: string, input: MarkInstallmentPaidInput = {}): AppData {
  const installment = data.installments.find(i => i.id === installmentId)
  if (!installment) return data

  const alreadyPaid = installment.paidAmount ?? 0
  const remaining = installment.amount - alreadyPaid
  const paymentAmount = Math.min(input.amount ?? remaining, remaining)
  if (paymentAmount <= 0) return data

  const newPaidAmount = alreadyPaid + paymentAmount
  const isFullyPaid = newPaidAmount >= installment.amount

  let newData: AppData = {
    ...data,
    installments: data.installments.map(i => i.id === installmentId ? {
      ...i,
      status: isFullyPaid ? 'paid' : 'partial',
      paidAmount: newPaidAmount,
      paidDate: input.paidDate || getTodayString(),
      paymentMethod: input.paymentMethod,
      notes: input.notes ?? i.notes,
      updatedAt: new Date().toISOString()
    } : i)
  }
  newData = recomputeDebtStatus(newData, installment.debtId)
  return newData
}

// Resets an installment back to pending, clearing all payment history for
// it. Used as an "undo my mistake" action, not a payment ledger edit.
export function unmarkInstallmentPaid(data: AppData, installmentId: string): AppData {
  const installment = data.installments.find(i => i.id === installmentId)
  if (!installment) return data

  let newData: AppData = {
    ...data,
    installments: data.installments.map(i => i.id === installmentId ? {
      ...i,
      status: 'pending',
      paidAmount: undefined,
      paidDate: undefined,
      paymentMethod: undefined,
      updatedAt: new Date().toISOString()
    } : i)
  }
  newData = recomputeDebtStatus(newData, installment.debtId)
  return newData
}

// Edits the schedule fields of an installment (month/due date/amount/notes).
// Never touches status/paidAmount/paidDate - already-paid history stays
// stable even if you tweak the due date later.
export function editInstallment(
  data: AppData,
  installmentId: string,
  updates: { month?: string; dueDate?: string; amount?: number; notes?: string }
): AppData {
  const newData: AppData = {
    ...data,
    installments: data.installments.map(i => i.id === installmentId
      ? { ...i, ...updates, updatedAt: new Date().toISOString() }
      : i)
  }
  return newData
}

// ============================================================================
// CALCULATIONS
// ============================================================================

export interface MonthlyTotals {
  expectedIncome: number
  receivedIncome: number
  pendingIncome: number
  totalExpenses: number
  totalSavings: number
  totalDebtPayments: number
  balance: number
}

export function calculateMonthlyTotals(data: AppData, month: string): MonthlyTotals {
  const instances = data.incomeInstances.filter(i => i.month === month)
  const expectedIncome = instances.reduce((sum, i) => sum + i.expectedAmount, 0)
  const receivedIncome = instances
    .filter(i => i.status === 'received')
    .reduce((sum, i) => sum + (i.receivedAmount ?? i.expectedAmount), 0)
  const pendingIncome = instances
    .filter(i => i.status === 'pending')
    .reduce((sum, i) => sum + i.expectedAmount, 0)

  const monthData = data.monthlyData.find(m => m.month === month)
  const totalExpenses = (monthData?.expenses || []).reduce((sum, e) => sum + e.amount, 0)
  const totalSavings = (monthData?.savings || []).reduce((sum, s) => sum + s.amount, 0)

  // Only money actually paid counts as an expense (paidAmount for
  // paid/partial installments) - a pending installment never reduces
  // balance, no matter how close its due date is. Bucketed by the
  // installment's scheduled month, not the calendar month it was paid in.
  const totalDebtPayments = data.installments
    .filter(i => (i.status === 'paid' || i.status === 'partial') && i.month === month)
    .reduce((sum, i) => sum + (i.paidAmount ?? 0), 0)

  const balance = receivedIncome - totalExpenses - totalSavings - totalDebtPayments

  return { expectedIncome, receivedIncome, pendingIncome, totalExpenses, totalSavings, totalDebtPayments, balance }
}

export function getExpensesByCategory(monthData: MonthlyData | undefined) {
  if (!monthData) return {}
  return monthData.expenses.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + expense.amount
    return acc
  }, {} as Record<string, number>)
}

export function getExpensesByPaymentMethod(monthData: MonthlyData | undefined) {
  const base: Record<string, number> = { 'mercado-pago': 0, 'visa': 0 }
  if (!monthData) return base as Record<PaymentMethod, number>
  return monthData.expenses.reduce((acc, expense) => {
    const method = expense.paymentMethod || 'mercado-pago'
    acc[method] = (acc[method] || 0) + expense.amount
    return acc
  }, base) as Record<PaymentMethod, number>
}

export function calculateAllTimeTotals(data: AppData) {
  const totalIncome = data.incomeInstances
    .filter(i => i.status === 'received')
    .reduce((sum, i) => sum + (i.receivedAmount ?? i.expectedAmount), 0)
  const totalExpenses = data.monthlyData.reduce((sum, m) => sum + m.expenses.reduce((s, e) => s + e.amount, 0), 0)
  const totalSavings = data.monthlyData.reduce((sum, m) => sum + m.savings.reduce((s, sv) => s + sv.amount, 0), 0)
  return { totalIncome, totalExpenses, totalSavings }
}

// How much of an installment is still owed - the full amount if untouched,
// or what's left after a partial payment. Zero once fully paid.
export function installmentRemaining(installment: DebtInstallment): number {
  if (installment.status === 'paid') return 0
  return installment.amount - (installment.paidAmount ?? 0)
}

// How much is still owed on a single debt: total minus everything actually
// paid so far. Deliberately NOT the sum of scheduled installments' remaining
// balances - if part of the total hasn't been broken into installments yet,
// it still counts as owed (see "Falta programar" in the debt form).
export function calculateDebtRemaining(data: AppData, debtId: string): number {
  const debt = data.debts.find(d => d.id === debtId)
  if (!debt) return 0
  const paid = data.installments
    .filter(i => i.debtId === debtId)
    .reduce((sum, i) => sum + (i.paidAmount ?? 0), 0)
  return Math.max(0, debt.totalAmount - paid)
}

// Total remaining across every debt - this answers "how much do I owe
// overall" (RESTA PAGAR), the headline number for the debts section.
export function calculateTotalDebtRemaining(data: AppData): number {
  return data.debts.reduce((sum, d) => sum + calculateDebtRemaining(data, d.id), 0)
}

export function getOverdueInstallments(data: AppData): DebtInstallment[] {
  const today = getTodayString()
  return data.installments.filter(i => i.status !== 'paid' && i.dueDate < today)
}

export function getUpcomingInstallments(data: AppData, days = 14): DebtInstallment[] {
  const today = getTodayString()
  const limitDate = new Date()
  limitDate.setDate(limitDate.getDate() + days)
  const limitStr = `${limitDate.getFullYear()}-${String(limitDate.getMonth() + 1).padStart(2, '0')}-${String(limitDate.getDate()).padStart(2, '0')}`
  return data.installments.filter(i => i.status !== 'paid' && i.dueDate >= today && i.dueDate <= limitStr)
}

export function getOverdueIncomeInstances(data: AppData): MonthlyIncomeInstance[] {
  const today = getTodayString()
  return data.incomeInstances.filter(i => i.status === 'pending' && i.expectedDate < today)
}

export function getPendingIncomeInstances(data: AppData): MonthlyIncomeInstance[] {
  return data.incomeInstances.filter(i => i.status === 'pending')
}
