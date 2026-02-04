'use client'

import { useState, useEffect, useCallback } from 'react'
import type { AppData, Expense, Income, Saving, ExpenseCategory, PaymentMethod, Debt } from '@/types'
import {
  loadData,
  addExpense as addExpenseService,
  addIncome as addIncomeService,
  addSaving as addSavingService,
  deleteExpense as deleteExpenseService,
  deleteIncome as deleteIncomeService,
  deleteSaving as deleteSavingService,
  calculateMonthlyTotals,
  getExpensesByCategory,
  getExpensesByPaymentMethod,
  calculateAllTimeTotals,
  clearAllData as clearAllDataService,
  addDebt as addDebtService,
  markDebtAsPaid as markDebtAsPaidService,
  deleteDebt as deleteDebtService,
  calculateTotalDebt
} from '@/services/storage'
import { getCurrentMonth } from '@/utils/helpers'

export function useExpenseData() {
  const [data, setData] = useState<AppData | null>(null)
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())
  const [isLoading, setIsLoading] = useState(true)

  // Load data on mount
  useEffect(() => {
    const loaded = loadData()
    setData(loaded)
    setIsLoading(false)
  }, [])

  // Get current month data
  const currentMonthData = data?.monthlyData.find(m => m.month === selectedMonth)

  // Calculate totals
  const monthlyTotals = calculateMonthlyTotals(currentMonthData)
  const expensesByCategory = getExpensesByCategory(currentMonthData)
  const expensesByPaymentMethod = getExpensesByPaymentMethod(currentMonthData)
  const allTimeTotals = data ? calculateAllTimeTotals(data) : { totalExpenses: 0, totalIncome: 0, totalSavings: 0 }
  const totalDebt = data ? calculateTotalDebt(data) : 0

  // Add expense
  const addExpense = useCallback((expense: {
    category: ExpenseCategory
    paymentMethod: PaymentMethod
    amount: number
    date: string
    description?: string
  }) => {
    if (!data) return
    const newData = addExpenseService(data, expense)
    setData(newData)
  }, [data])

  // Add income
  const addIncome = useCallback((income: {
    amount: number
    date: string
    type: 'salary' | 'additional'
    description?: string
  }) => {
    if (!data) return
    const newData = addIncomeService(data, income)
    setData(newData)
  }, [data])

  // Add saving
  const addSaving = useCallback((saving: {
    amount: number
    date: string
    description?: string
  }) => {
    if (!data) return
    const newData = addSavingService(data, saving)
    setData(newData)
  }, [data])

  // Delete functions
  const deleteExpense = useCallback((id: string) => {
    if (!data) return
    const newData = deleteExpenseService(data, id)
    setData(newData)
  }, [data])

  const deleteIncome = useCallback((id: string) => {
    if (!data) return
    const newData = deleteIncomeService(data, id)
    setData(newData)
  }, [data])

  const deleteSaving = useCallback((id: string) => {
    if (!data) return
    const newData = deleteSavingService(data, id)
    setData(newData)
  }, [data])

  // Clear all data
  const clearAllData = useCallback(() => {
    const freshData = clearAllDataService()
    setData(freshData)
  }, [])

  // Add debt
  const addDebt = useCallback((debt: {
    personName: string
    amount: number
    reason?: string
    date: string
  }) => {
    if (!data) return
    const newData = addDebtService(data, debt)
    setData(newData)
  }, [data])

  // Mark debt as paid
  const markDebtAsPaid = useCallback((id: string) => {
    if (!data) return
    const newData = markDebtAsPaidService(data, id)
    setData(newData)
  }, [data])

  // Delete debt
  const deleteDebt = useCallback((id: string) => {
    if (!data) return
    const newData = deleteDebtService(data, id)
    setData(newData)
  }, [data])

  // Get all months with data
  const availableMonths = data?.monthlyData.map(m => m.month) || []

  return {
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
  }
}
