// Expense categories
export type ExpenseCategory = 'facultad' | 'comida' | 'gastos-extra' | 'salidas'

// Payment methods
export type PaymentMethod = 'mercado-pago' | 'visa'

export interface Expense {
  id: string
  category: ExpenseCategory
  paymentMethod: PaymentMethod
  amount: number
  date: string
  month: string
  description?: string
}

// Debt interface
export interface Debt {
  id: string
  personName: string
  amount: number
  reason?: string
  date: string
  isPaid: boolean
}

export interface Income {
  id: string
  amount: number
  date: string
  month: string
  type: 'salary' | 'additional'
  description?: string
}

export interface Saving {
  id: string
  amount: number
  date: string
  month: string
  description?: string
}

export interface MonthlyData {
  month: string
  expenses: Expense[]
  incomes: Income[]
  savings: Saving[]
}

export interface User {
  name: string
}

export interface AppData {
  user: User
  monthlyData: MonthlyData[]
  debts: Debt[]
}

// Category labels in Spanish
export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  'facultad': 'Facultad',
  'comida': 'Comida',
  'gastos-extra': 'Gastos Extra',
  'salidas': 'Salidas'
}

// Category colors for charts
export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'facultad': 'var(--chart-1)',
  'comida': 'var(--chart-2)',
  'gastos-extra': 'var(--chart-3)',
  'salidas': 'var(--chart-4)'
}

// Payment method labels
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  'mercado-pago': 'Mercado Pago',
  'visa': 'Visa'
}

// Payment method colors
export const PAYMENT_METHOD_COLORS: Record<PaymentMethod, string> = {
  'mercado-pago': 'var(--chart-2)',
  'visa': 'var(--chart-1)'
}
