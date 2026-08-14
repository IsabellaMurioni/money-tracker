'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import type { AppData, ExpenseCategory, PaymentMethod, Debt } from '@/types'
import {
  // pure reducers - unchanged business logic, reused as-is (see storage.ts;
  // they no longer touch localStorage themselves, see the note there)
  addExpense as addExpenseService,
  deleteExpense as deleteExpenseService,
  editExpense as editExpenseService,
  addSaving as addSavingService,
  deleteSaving as deleteSavingService,
  editSaving as editSavingService,
  calculateMonthlyTotals,
  getExpensesByCategory,
  getExpensesByPaymentMethod,
  calculateAllTimeTotals,
  calculateTotalDebtRemaining,
  calculateDebtRemaining,
  ensureInstancesAround,
  addRecurringIncome as addRecurringIncomeService,
  updateRecurringIncome as updateRecurringIncomeService,
  setRecurringIncomeActive as setRecurringIncomeActiveService,
  deleteRecurringIncome as deleteRecurringIncomeService,
  addExtraIncome as addExtraIncomeService,
  markIncomeReceived as markIncomeReceivedService,
  unmarkIncomeReceived as unmarkIncomeReceivedService,
  deleteIncomeInstance as deleteIncomeInstanceService,
  editIncomeInstance as editIncomeInstanceService,
  addDebt as addDebtService,
  editDebt as editDebtService,
  deleteDebt as deleteDebtService,
  addInstallment as addInstallmentService,
  deleteInstallment as deleteInstallmentService,
  markInstallmentPaid as markInstallmentPaidService,
  unmarkInstallmentPaid as unmarkInstallmentPaidService,
  editInstallment as editInstallmentService,
  getOverdueInstallments,
  getUpcomingInstallments,
  getOverdueIncomeInstances,
  getPendingIncomeInstances,
  type RecurringIncomeInput,
  type ExtraIncomeInput,
  type MarkReceivedInput,
  type DebtInput,
  type DebtInstallmentInput,
  type MarkInstallmentPaidInput
} from '@/services/storage'
import { generateId } from '@/utils/helpers'
import { loadAllData } from '@/services/remoteStorage'
import {
  recurringIncomesDb,
  incomeInstancesDb,
  expensesDb,
  savingsDb,
  debtsDb,
  installmentsDb
} from '@/services/db'
import type { SyncStatus } from '@/components/sync-status-indicator'
import { getCurrentMonth } from '@/utils/helpers'

// Finds records present in `next` but not `prev`, by id.
function findNew<T extends { id: string }>(prev: T[], next: T[]): T[] {
  const prevIds = new Set(prev.map((x) => x.id))
  return next.filter((x) => !prevIds.has(x.id))
}

function allExpenses(data: AppData) {
  return data.monthlyData.flatMap((m) => m.expenses)
}
function allSavings(data: AppData) {
  return data.monthlyData.flatMap((m) => m.savings)
}

export function useExpenseData(userId: string | null, fallbackName: string) {
  const [data, setData] = useState<AppData | null>(null)
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())
  const [isLoading, setIsLoading] = useState(true)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('synced')

  const userIdRef = useRef(userId)
  const fallbackNameRef = useRef(fallbackName)
  userIdRef.current = userId
  fallbackNameRef.current = fallbackName

  // Always-fresh snapshot of the current data, kept in sync during render
  // (safe - unlike calling setState during render, assigning a ref is
  // fine) AND updated synchronously right after every local mutation below.
  // Every action reads FROM this ref and calls setData with an already-
  // computed plain VALUE, never a function.
  //
  // Why: React Strict Mode (on by default in `next dev`) deliberately
  // double-invokes functions passed to setState, to help surface impure
  // updaters. Any action here that generates a new id (generateId()) AND
  // does so inside a `setData(prev => ...)` function would get invoked
  // twice, generating two DIFFERENT ids for what should be one record - and
  // BOTH would get persisted, writing duplicate rows to the database. This
  // was a real bug, caught via testing (one click -> two rows). The fix:
  // generate ids once in plain callback code, compute the next state once,
  // call `setData(next)` with that already-computed value - a value can't
  // be "double-invoked", only a function can.
  const dataRef = useRef<AppData | null>(null)
  dataRef.current = data

  function commit(next: AppData) {
    dataRef.current = next
    setData(next)
  }

  // Initial load, once we know who's logged in.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setIsLoading(true)
    loadAllData(userId, fallbackName)
      .then((loaded) => {
        if (cancelled) return
        commit(ensureInstancesAround(loaded, getCurrentMonth()))
        setSyncStatus('synced')
      })
      .catch((err) => {
        console.error('Failed to load data from Supabase:', err)
        if (!cancelled) setSyncStatus(navigator.onLine ? 'error' : 'offline')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  // Whenever the viewed month changes, make sure it (and a small window
  // around it) has generated income instances - and push any newly
  // generated ones to Supabase.
  useEffect(() => {
    if (isLoading || !userId) return
    const prev = dataRef.current
    if (!prev) return
    const next = ensureInstancesAround(prev, selectedMonth)
    if (next === prev) return
    const created = findNew(prev.incomeInstances, next.incomeInstances)
    commit(next)
    if (created.length > 0) {
      incomeInstancesDb.insertMany(created).catch((err) => {
        console.error('Failed to persist generated income instances:', err)
        setSyncStatus('error')
      })
    }
  }, [selectedMonth, isLoading, userId])

  // Runs a remote write against the current optimistic local state. On
  // failure: show the error status and resync local state from the
  // database, so the UI never keeps displaying a change that didn't
  // actually save (see approved plan, sync-status requirement).
  const persist = useCallback(async (fn: () => Promise<void>) => {
    setSyncStatus('syncing')
    try {
      await fn()
      setSyncStatus('synced')
    } catch (err) {
      console.error('Sync error:', err)
      const uid = userIdRef.current
      if (!uid) {
        setSyncStatus('offline')
        return
      }
      try {
        const fresh = await loadAllData(uid, fallbackNameRef.current)
        commit(fresh)
        setSyncStatus('error')
      } catch {
        setSyncStatus('offline')
      }
    }
  }, [])

  const currentMonthData = data?.monthlyData.find((m) => m.month === selectedMonth)

  const monthlyTotals = useMemo(
    () => (data ? calculateMonthlyTotals(data, selectedMonth) : {
      expectedIncome: 0, receivedIncome: 0, pendingIncome: 0,
      totalExpenses: 0, totalSavings: 0, totalDebtPayments: 0, balance: 0
    }),
    [data, selectedMonth]
  )

  const expensesByCategory = useMemo(() => getExpensesByCategory(currentMonthData), [currentMonthData])
  const expensesByPaymentMethod = useMemo(() => getExpensesByPaymentMethod(currentMonthData), [currentMonthData])
  const allTimeTotals = useMemo(
    () => (data ? calculateAllTimeTotals(data) : { totalIncome: 0, totalExpenses: 0, totalSavings: 0 }),
    [data]
  )
  const totalDebtRemaining = useMemo(() => (data ? calculateTotalDebtRemaining(data) : 0), [data])

  const monthIncomeInstances = useMemo(() => {
    if (!data) return []
    return data.incomeInstances
      .filter((i) => i.month === selectedMonth)
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1
        return a.expectedDate.localeCompare(b.expectedDate)
      })
  }, [data, selectedMonth])

  const pendingIncomeThisMonth = useMemo(
    () => monthIncomeInstances.filter((i) => i.status === 'pending'),
    [monthIncomeInstances]
  )

  const overdueIncomeInstances = useMemo(() => (data ? getOverdueIncomeInstances(data) : []), [data])
  const pendingIncomeInstances = useMemo(() => (data ? getPendingIncomeInstances(data) : []), [data])
  const overdueInstallments = useMemo(() => (data ? getOverdueInstallments(data) : []), [data])
  const upcomingInstallments = useMemo(() => (data ? getUpcomingInstallments(data, 14) : []), [data])

  const installmentsForMonth = useMemo(
    () => (data ? data.installments.filter((i) => i.month === selectedMonth) : []),
    [data, selectedMonth]
  )

  const debtsWithProgress = useMemo(() => {
    if (!data) return []
    return data.debts.map((debt: Debt) => {
      const installments = data.installments
        .filter((i) => i.debtId === debt.id)
        .sort((a, b) => a.installmentNumber - b.installmentNumber)
      const paid = installments.reduce((s, i) => s + (i.paidAmount ?? 0), 0)
      const remaining = calculateDebtRemaining(data, debt.id)
      return { debt, installments, paid, remaining }
    })
  }, [data])

  // ---- actions: each generates any new id(s) once, computes the next
  // state once from dataRef, commits that plain value, then persists using
  // the exact same known id(s) - see the `commit`/dataRef note above ----

  const addExpense = useCallback((expense: {
    category: ExpenseCategory
    paymentMethod: PaymentMethod
    amount: number
    date: string
    description?: string
  }) => {
    const prev = dataRef.current
    if (!prev) return
    const id = generateId()
    const next = addExpenseService(prev, expense, id)
    commit(next)
    const [created] = findNew(allExpenses(prev), allExpenses(next))
    if (created) persist(() => expensesDb.insert(created))
  }, [persist])

  const deleteExpense = useCallback((id: string) => {
    const prev = dataRef.current
    if (!prev) return
    commit(deleteExpenseService(prev, id))
    persist(() => expensesDb.remove(id))
  }, [persist])

  const editExpense = useCallback((id: string, updates: {
    category?: ExpenseCategory
    paymentMethod?: PaymentMethod
    amount?: number
    date?: string
    description?: string
  }) => {
    const prev = dataRef.current
    if (!prev) return
    commit(editExpenseService(prev, id, updates))
    persist(() => expensesDb.update(id, updates))
  }, [persist])

  const addSaving = useCallback((saving: { amount: number; date: string; description?: string }) => {
    const prev = dataRef.current
    if (!prev) return
    const id = generateId()
    const next = addSavingService(prev, saving, id)
    commit(next)
    const [created] = findNew(allSavings(prev), allSavings(next))
    if (created) persist(() => savingsDb.insert(created))
  }, [persist])

  const deleteSaving = useCallback((id: string) => {
    const prev = dataRef.current
    if (!prev) return
    commit(deleteSavingService(prev, id))
    persist(() => savingsDb.remove(id))
  }, [persist])

  const editSaving = useCallback((id: string, updates: { amount?: number; date?: string; description?: string }) => {
    const prev = dataRef.current
    if (!prev) return
    commit(editSavingService(prev, id, updates))
    persist(() => savingsDb.update(id, updates))
  }, [persist])

  const addRecurringIncome = useCallback((input: RecurringIncomeInput) => {
    const prev = dataRef.current
    if (!prev) return
    const id = generateId()
    const createdAt = new Date().toISOString()
    const withNew = addRecurringIncomeService(prev, input, id, createdAt)
    const next = ensureInstancesAround(withNew, selectedMonth)
    commit(next)
    const createdInstances = findNew(withNew.incomeInstances, next.incomeInstances)
    persist(async () => {
      await recurringIncomesDb.insert({ id, active: true, createdAt, ...input })
      if (createdInstances.length > 0) await incomeInstancesDb.insertMany(createdInstances)
    })
  }, [selectedMonth, persist])

  const updateRecurringIncome = useCallback((id: string, input: Partial<RecurringIncomeInput>) => {
    const prev = dataRef.current
    if (!prev) return
    commit(updateRecurringIncomeService(prev, id, input))
    persist(() => recurringIncomesDb.update(id, input))
  }, [persist])

  const setRecurringIncomeActive = useCallback((id: string, active: boolean) => {
    const prev = dataRef.current
    if (!prev) return
    commit(setRecurringIncomeActiveService(prev, id, active))
    persist(() => recurringIncomesDb.update(id, { active }))
  }, [persist])

  const deleteRecurringIncome = useCallback((id: string) => {
    const prev = dataRef.current
    if (!prev) return
    commit(deleteRecurringIncomeService(prev, id))
    persist(() => recurringIncomesDb.remove(id))
  }, [persist])

  const addExtraIncome = useCallback((input: ExtraIncomeInput) => {
    const prev = dataRef.current
    if (!prev) return
    const id = generateId()
    const next = addExtraIncomeService(prev, input, id)
    commit(next)
    const [created] = findNew(prev.incomeInstances, next.incomeInstances)
    if (created) persist(() => incomeInstancesDb.insert(created))
  }, [persist])

  const markIncomeReceived = useCallback((instanceId: string, input?: MarkReceivedInput) => {
    const prev = dataRef.current
    if (!prev) return
    commit(markIncomeReceivedService(prev, instanceId, input))
    persist(() => incomeInstancesDb.update(instanceId, {
      status: 'received',
      receivedDate: input?.receivedDate,
      receivedAmount: input?.receivedAmount,
      paymentMethod: input?.paymentMethod,
      notes: input?.notes
    }))
  }, [persist])

  const unmarkIncomeReceived = useCallback((instanceId: string) => {
    const prev = dataRef.current
    if (!prev) return
    commit(unmarkIncomeReceivedService(prev, instanceId))
    persist(() => incomeInstancesDb.update(instanceId, {
      status: 'pending', receivedDate: undefined, receivedAmount: undefined, paymentMethod: undefined
    }))
  }, [persist])

  const deleteIncomeInstance = useCallback((instanceId: string) => {
    const prev = dataRef.current
    if (!prev) return
    commit(deleteIncomeInstanceService(prev, instanceId))
    persist(() => incomeInstancesDb.remove(instanceId))
  }, [persist])

  const editIncomeInstance = useCallback((instanceId: string, updates: {
    name?: string
    expectedAmount?: number
    expectedDate?: string
    category?: string
    notes?: string
    receivedAmount?: number
    receivedDate?: string
    paymentMethod?: PaymentMethod | string
  }) => {
    const prev = dataRef.current
    if (!prev) return
    commit(editIncomeInstanceService(prev, instanceId, updates))
    persist(() => incomeInstancesDb.update(instanceId, updates))
  }, [persist])

  const addDebt = useCallback((input: DebtInput) => {
    const prev = dataRef.current
    if (!prev) return
    const debtId = generateId()
    const installmentIds = input.installments.map(() => generateId())
    const now = new Date().toISOString()
    const next = addDebtService(prev, input, debtId, installmentIds, now)
    commit(next)
    const createdDebt = next.debts.find((d) => d.id === debtId)
    const createdInstallments = next.installments.filter((i) => i.debtId === debtId)
    persist(async () => {
      if (createdDebt) await debtsDb.insert(createdDebt)
      if (createdInstallments.length > 0) await installmentsDb.upsertMany(createdInstallments)
    })
  }, [persist])

  const editDebt = useCallback((debtId: string, updates: { name?: string; totalAmount?: number; notes?: string }) => {
    const prev = dataRef.current
    if (!prev) return
    commit(editDebtService(prev, debtId, updates))
    persist(() => debtsDb.update(debtId, updates))
  }, [persist])

  const deleteDebt = useCallback((debtId: string) => {
    const prev = dataRef.current
    if (!prev) return
    commit(deleteDebtService(prev, debtId))
    // debt_installments cascade-deletes in the database - one call covers both.
    persist(() => debtsDb.remove(debtId))
  }, [persist])

  const addInstallment = useCallback((debtId: string, input: DebtInstallmentInput) => {
    const prev = dataRef.current
    if (!prev) return
    const id = generateId()
    const next = addInstallmentService(prev, debtId, input, id)
    commit(next)
    const forDebt = next.installments.filter((i) => i.debtId === debtId)
    const newDebtStatus = next.debts.find((d) => d.id === debtId)?.status
    persist(async () => {
      await installmentsDb.upsertMany(forDebt)
      if (newDebtStatus) await debtsDb.update(debtId, { status: newDebtStatus })
    })
  }, [persist])

  const deleteInstallment = useCallback((installmentId: string) => {
    const prev = dataRef.current
    if (!prev) return
    const installment = prev.installments.find((i) => i.id === installmentId)
    const next = deleteInstallmentService(prev, installmentId)
    commit(next)
    if (!installment) return
    const remaining = next.installments.filter((i) => i.debtId === installment.debtId)
    const newDebtStatus = next.debts.find((d) => d.id === installment.debtId)?.status
    persist(async () => {
      await installmentsDb.remove(installmentId)
      if (remaining.length > 0) await installmentsDb.upsertMany(remaining)
      if (newDebtStatus) await debtsDb.update(installment.debtId, { status: newDebtStatus })
    })
  }, [persist])

  const markInstallmentPaid = useCallback((installmentId: string, input?: MarkInstallmentPaidInput) => {
    const prev = dataRef.current
    if (!prev) return
    const installment = prev.installments.find((i) => i.id === installmentId)
    const next = markInstallmentPaidService(prev, installmentId, input)
    commit(next)
    const updated = next.installments.find((i) => i.id === installmentId)
    const newDebtStatus = installment ? next.debts.find((d) => d.id === installment.debtId)?.status : undefined
    if (updated) {
      persist(async () => {
        await installmentsDb.update(installmentId, {
          status: updated.status,
          paidAmount: updated.paidAmount,
          paidDate: updated.paidDate,
          paymentMethod: updated.paymentMethod,
          notes: updated.notes
        })
        if (installment && newDebtStatus) await debtsDb.update(installment.debtId, { status: newDebtStatus })
      })
    }
  }, [persist])

  const unmarkInstallmentPaid = useCallback((installmentId: string) => {
    const prev = dataRef.current
    if (!prev) return
    const installment = prev.installments.find((i) => i.id === installmentId)
    const next = unmarkInstallmentPaidService(prev, installmentId)
    commit(next)
    const newDebtStatus = installment ? next.debts.find((d) => d.id === installment.debtId)?.status : undefined
    persist(async () => {
      await installmentsDb.update(installmentId, {
        status: 'pending', paidAmount: undefined, paidDate: undefined, paymentMethod: undefined
      })
      if (installment && newDebtStatus) await debtsDb.update(installment.debtId, { status: newDebtStatus })
    })
  }, [persist])

  const editInstallment = useCallback((installmentId: string, updates: { month?: string; dueDate?: string; amount?: number; notes?: string }) => {
    const prev = dataRef.current
    if (!prev) return
    commit(editInstallmentService(prev, installmentId, updates))
    persist(() => installmentsDb.update(installmentId, updates))
  }, [persist])

  // Refreshes local state from Supabase - used by the "Reintentar" retry
  // action when the initial load fails (see dashboard.tsx).
  const refresh = useCallback(async () => {
    const uid = userIdRef.current
    if (!uid) return
    const fresh = await loadAllData(uid, fallbackNameRef.current)
    commit(ensureInstancesAround(fresh, selectedMonth))
  }, [selectedMonth])

  return {
    data,
    isLoading,
    syncStatus,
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
    pendingIncomeInstances,
    overdueInstallments,
    upcomingInstallments,
    installmentsForMonth,
    debtsWithProgress,
    recurringIncomes: data?.recurringIncomes || [],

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
  }
}
