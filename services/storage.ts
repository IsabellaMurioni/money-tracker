import type { AppData, Expense, Income, Saving, MonthlyData, Debt, PaymentMethod } from '@/types'
import { generateId, getCurrentMonth, getMonthFromDate } from '@/utils/helpers'

const STORAGE_KEY = 'expense-tracker-data'

// Default app data
const DEFAULT_DATA: AppData = {
  user: { name: 'Isabella' },
  monthlyData: [],
  debts: []
}

// Load data from localStorage
export function loadData(): AppData {
  if (typeof window === 'undefined') return DEFAULT_DATA
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored) as AppData
    }
  } catch (error) {
    console.error('Error loading data:', error)
  }
  
  return DEFAULT_DATA
}

// Save data to localStorage
export function saveData(data: AppData): void {
  if (typeof window === 'undefined') return
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (error) {
    console.error('Error saving data:', error)
  }
}

// Get or create monthly data
function getOrCreateMonthlyData(data: AppData, month: string): MonthlyData {
  let monthData = data.monthlyData.find(m => m.month === month)
  
  if (!monthData) {
    monthData = {
      month,
      expenses: [],
      incomes: [],
      savings: []
    }
    data.monthlyData.push(monthData)
    data.monthlyData.sort((a, b) => b.month.localeCompare(a.month))
  }
  
  return monthData
}

// Add expense
export function addExpense(
  data: AppData,
  expense: Omit<Expense, 'id' | 'month'>
): AppData {
  const month = getMonthFromDate(expense.date)
  const newData = { ...data, monthlyData: [...data.monthlyData] }
  const monthData = getOrCreateMonthlyData(newData, month)
  
  const newExpense: Expense = {
    ...expense,
    id: generateId(),
    month
  }
  
  monthData.expenses = [...monthData.expenses, newExpense]
  saveData(newData)
  return newData
}

// Add income
export function addIncome(
  data: AppData,
  income: Omit<Income, 'id' | 'month'>
): AppData {
  const month = getMonthFromDate(income.date)
  const newData = { ...data, monthlyData: [...data.monthlyData] }
  const monthData = getOrCreateMonthlyData(newData, month)
  
  const newIncome: Income = {
    ...income,
    id: generateId(),
    month
  }
  
  monthData.incomes = [...monthData.incomes, newIncome]
  saveData(newData)
  return newData
}

// Add saving
export function addSaving(
  data: AppData,
  saving: Omit<Saving, 'id' | 'month'>
): AppData {
  const month = getMonthFromDate(saving.date)
  const newData = { ...data, monthlyData: [...data.monthlyData] }
  const monthData = getOrCreateMonthlyData(newData, month)
  
  const newSaving: Saving = {
    ...saving,
    id: generateId(),
    month
  }
  
  monthData.savings = [...monthData.savings, newSaving]
  saveData(newData)
  return newData
}

// Delete expense
export function deleteExpense(data: AppData, expenseId: string): AppData {
  const newData = {
    ...data,
    monthlyData: data.monthlyData.map(month => ({
      ...month,
      expenses: month.expenses.filter(e => e.id !== expenseId)
    }))
  }
  saveData(newData)
  return newData
}

// Delete income
export function deleteIncome(data: AppData, incomeId: string): AppData {
  const newData = {
    ...data,
    monthlyData: data.monthlyData.map(month => ({
      ...month,
      incomes: month.incomes.filter(i => i.id !== incomeId)
    }))
  }
  saveData(newData)
  return newData
}

// Delete saving
export function deleteSaving(data: AppData, savingId: string): AppData {
  const newData = {
    ...data,
    monthlyData: data.monthlyData.map(month => ({
      ...month,
      savings: month.savings.filter(s => s.id !== savingId)
    }))
  }
  saveData(newData)
  return newData
}

// Calculate totals for a month
export function calculateMonthlyTotals(monthData: MonthlyData | undefined) {
  if (!monthData) {
    return {
      totalExpenses: 0,
      totalIncome: 0,
      totalSavings: 0,
      balance: 0
    }
  }
  
  const totalExpenses = monthData.expenses.reduce((sum, e) => sum + e.amount, 0)
  const totalIncome = monthData.incomes.reduce((sum, i) => sum + i.amount, 0)
  const totalSavings = monthData.savings.reduce((sum, s) => sum + s.amount, 0)
  const balance = totalIncome - totalExpenses - totalSavings
  
  return { totalExpenses, totalIncome, totalSavings, balance }
}

// Get expenses by category for a month
export function getExpensesByCategory(monthData: MonthlyData | undefined) {
  if (!monthData) return {}
  
  return monthData.expenses.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + expense.amount
    return acc
  }, {} as Record<string, number>)
}

// Get all-time totals
export function calculateAllTimeTotals(data: AppData) {
  return data.monthlyData.reduce(
    (acc, month) => {
      const { totalExpenses, totalIncome, totalSavings } = calculateMonthlyTotals(month)
      return {
        totalExpenses: acc.totalExpenses + totalExpenses,
        totalIncome: acc.totalIncome + totalIncome,
        totalSavings: acc.totalSavings + totalSavings
      }
    },
    { totalExpenses: 0, totalIncome: 0, totalSavings: 0 }
  )
}

// Get expenses by payment method for a month
export function getExpensesByPaymentMethod(monthData: MonthlyData | undefined) {
  if (!monthData) return { 'mercado-pago': 0, 'visa': 0 }
  
  return monthData.expenses.reduce((acc, expense) => {
    const method = expense.paymentMethod || 'mercado-pago'
    acc[method] = (acc[method] || 0) + expense.amount
    return acc
  }, { 'mercado-pago': 0, 'visa': 0 } as Record<PaymentMethod, number>)
}

// Add debt
export function addDebt(
  data: AppData,
  debt: Omit<Debt, 'id' | 'isPaid'>
): AppData {
  const newDebt: Debt = {
    ...debt,
    id: generateId(),
    isPaid: false
  }
  
  const newData = {
    ...data,
    debts: [...(data.debts || []), newDebt]
  }
  saveData(newData)
  return newData
}

// Mark debt as paid
export function markDebtAsPaid(data: AppData, debtId: string): AppData {
  const newData = {
    ...data,
    debts: (data.debts || []).map(debt => 
      debt.id === debtId ? { ...debt, isPaid: true } : debt
    )
  }
  saveData(newData)
  return newData
}

// Delete debt
export function deleteDebt(data: AppData, debtId: string): AppData {
  const newData = {
    ...data,
    debts: (data.debts || []).filter(debt => debt.id !== debtId)
  }
  saveData(newData)
  return newData
}

// Calculate total debt
export function calculateTotalDebt(data: AppData): number {
  return (data.debts || [])
    .filter(debt => !debt.isPaid)
    .reduce((sum, debt) => sum + debt.amount, 0)
}

// Clear all data
export function clearAllData(): AppData {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY)
  }
  return DEFAULT_DATA
}
