// ============================================================================
// EXPENSES
// ============================================================================

// Expense categories
export type ExpenseCategory = 'facultad' | 'comida' | 'gastos-extra' | 'salidas' | 'transporte' | 'servicios' | 'salud' | 'otro'

// Payment methods
export type PaymentMethod = 'mercado-pago' | 'visa' | 'efectivo' | 'transferencia' | 'otro'

export interface Expense {
  id: string
  category: ExpenseCategory
  paymentMethod: PaymentMethod
  amount: number
  date: string
  month: string
  description?: string
}

export interface Saving {
  id: string
  amount: number
  date: string
  month: string
  description?: string
}

// ============================================================================
// INCOME
// ============================================================================
//
// Concept split (see project notes):
// 1. RecurringIncome        -> the definition/config of a recurring source
//    (salary, client, etc). Editing this never rewrites history.
// 2. MonthlyIncomeInstance  -> one expected payment for one specific month.
//    Generated from a RecurringIncome (or created directly for one-off
//    "extra" income). Holds its own snapshot of amount/date/name so past
//    months stay stable even if the recurring config changes later, and
//    holds the pending/received status + actual received data.
//
// A "transaction" for income is not stored separately: a received
// MonthlyIncomeInstance IS the income transaction. This avoids keeping two
// copies of the same fact in sync.

export type IncomeFrequency = 'monthly' | 'selected-months'

// When during the month the income is expected.
export type PaymentWindow = 'first-week' | 'second-week' | 'third-week' | 'fourth-week' | 'specific-day'

export interface RecurringIncome {
  id: string
  name: string
  amount: number
  frequency: IncomeFrequency
  /** 1-12, only used when frequency === 'selected-months' */
  selectedMonths?: number[]
  /** YYYY-MM-DD, income does not apply before this date */
  startDate: string
  /** YYYY-MM-DD, optional, income does not apply after this date */
  endDate?: string
  paymentWindow: PaymentWindow
  /** 1-31, only used when paymentWindow === 'specific-day' */
  expectedDay?: number
  active: boolean
  notes?: string
  createdAt: string
}

export type IncomeStatus = 'pending' | 'received'

export interface MonthlyIncomeInstance {
  id: string
  /** undefined for manually added extra/one-time income */
  recurringIncomeId?: string
  /** YYYY-MM, the month this expected payment belongs to */
  month: string
  /** snapshot of the source name at generation time */
  name: string
  /** snapshot of expected amount at generation time */
  expectedAmount: number
  /** YYYY-MM-DD, snapshot of the expected payment date */
  expectedDate: string
  /** human label for the expected window, e.g. "Primera semana" */
  paymentWindowLabel: string
  /** free text source/category, mainly for extra income */
  category?: string
  status: IncomeStatus
  receivedDate?: string
  receivedAmount?: number
  paymentMethod?: PaymentMethod | string
  notes?: string
  isExtra?: boolean
}

// ============================================================================
// DEBTS
// ============================================================================

export type DebtStatus = 'active' | 'completed'

// Installments are defined individually when the debt is created (or added
// later) - amounts don't have to be equal and there's no auto-split. See
// DebtInstallment below.
export interface Debt {
  id: string
  name: string
  totalAmount: number
  notes?: string
  status: DebtStatus
  createdAt: string
}

// 'partial' covers a payment smaller than the installment amount - see
// paidAmount. The core flow is still "one installment, one payment"; partial
// just means that payment didn't cover the full amount yet.
export type InstallmentStatus = 'pending' | 'partial' | 'paid'

export interface DebtInstallment {
  id: string
  debtId: string
  installmentNumber: number
  /** YYYY-MM - which month this installment is scheduled/planned for. Kept
   *  as its own field (not just derived from dueDate) so it can be set
   *  independently, e.g. a due date that slides into the next month. */
  month: string
  /** YYYY-MM-DD - when it's due. Distinct from paidDate: due date is when
   *  it was supposed to be paid, paidDate is when it actually was. */
  dueDate: string
  amount: number
  status: InstallmentStatus
  /** cumulative amount actually paid so far (<= amount). Only set once a
   *  payment has been made. */
  paidAmount?: number
  /** date of the most recent payment against this installment */
  paidDate?: string
  paymentMethod?: PaymentMethod | string
  notes?: string
  createdAt: string
  updatedAt: string
}

// ============================================================================
// APP DATA
// ============================================================================

export interface MonthlyData {
  month: string
  expenses: Expense[]
  savings: Saving[]
}

export interface User {
  name: string
}

export interface AppData {
  user: User
  monthlyData: MonthlyData[]
  recurringIncomes: RecurringIncome[]
  incomeInstances: MonthlyIncomeInstance[]
  debts: Debt[]
  installments: DebtInstallment[]
  /** schema version, used for migrations */
  version: 2
}

// Combined transaction shape used for history views. Always derived, never
// stored directly.
export type TransactionType = 'income' | 'expense' | 'debt-payment' | 'saving'

export interface DerivedTransaction {
  id: string
  type: TransactionType
  description: string
  amount: number
  date: string
  month: string
  category?: string
  notes?: string
}

// ============================================================================
// LABELS
// ============================================================================

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  'facultad': 'Facultad',
  'comida': 'Comida',
  'gastos-extra': 'Gastos Extra',
  'salidas': 'Salidas',
  'transporte': 'Transporte',
  'servicios': 'Servicios',
  'salud': 'Salud',
  'otro': 'Otro'
}

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'facultad': 'var(--chart-1)',
  'comida': 'var(--chart-2)',
  'gastos-extra': 'var(--chart-3)',
  'salidas': 'var(--chart-4)',
  'transporte': 'var(--chart-5)',
  'servicios': 'var(--chart-1)',
  'salud': 'var(--chart-2)',
  'otro': 'var(--chart-3)'
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  'mercado-pago': 'Mercado Pago',
  'visa': 'Visa',
  'efectivo': 'Efectivo',
  'transferencia': 'Transferencia',
  'otro': 'Otro'
}

export const PAYMENT_METHOD_COLORS: Record<PaymentMethod, string> = {
  'mercado-pago': 'var(--chart-2)',
  'visa': 'var(--chart-1)',
  'efectivo': 'var(--chart-3)',
  'transferencia': 'var(--chart-4)',
  'otro': 'var(--chart-5)'
}

export const PAYMENT_WINDOW_LABELS: Record<PaymentWindow, string> = {
  'first-week': 'Primera semana del mes',
  'second-week': 'Segunda semana del mes',
  'third-week': 'Tercera semana del mes',
  'fourth-week': 'Cuarta semana del mes',
  'specific-day': 'Dia especifico'
}
