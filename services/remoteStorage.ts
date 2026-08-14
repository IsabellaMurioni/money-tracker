import type { AppData } from '@/types'
import {
  recurringIncomesDb,
  incomeInstancesDb,
  expensesDb,
  savingsDb,
  debtsDb,
  installmentsDb,
  profilesDb
} from '@/services/db'

// Retries a flaky call once after a short delay. Guards against the kind of
// transient failure seen right after login (a REST call reaching Postgrest
// a beat before the fresh session token has fully propagated, e.g. a
// momentary "JWT issued at future" 401 on one table while every other call
// with the identical token succeeds seconds later) - not a real auth
// problem, just needs one retry.
async function withRetry<T>(fn: () => Promise<T>, delayMs = 700): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    await new Promise((r) => setTimeout(r, delayMs))
    return await fn()
  }
}

// profiles is genuinely optional (just the display name, not core financial
// data) - never let a hiccup there sink the whole load. Falls back to null,
// which loadAllData already handles via the fallbackName parameter.
async function getProfileSafely(userId: string) {
  try {
    return await profilesDb.get(userId)
  } catch (err) {
    console.error('Failed to load profile (non-fatal):', err)
    return null
  }
}

// Assembles the exact same AppData shape the app has always used
// (types/index.ts), sourced from Supabase instead of localStorage. Every
// calculate*/get* function in services/storage.ts and every UI component
// keeps working completely unmodified against this shape - this is the
// entire point of the abstraction.
export async function loadAllData(userId: string, fallbackName: string): Promise<AppData> {
  const [recurringIncomes, incomeInstances, expenses, savings, debts, installments, profile] = await Promise.all([
    withRetry(() => recurringIncomesDb.list()),
    withRetry(() => incomeInstancesDb.list()),
    withRetry(() => expensesDb.list()),
    withRetry(() => savingsDb.list()),
    withRetry(() => debtsDb.list()),
    withRetry(() => installmentsDb.list()),
    getProfileSafely(userId)
  ])

  // Reassemble the monthlyData[] grouping the rest of the app expects -
  // expenses/savings already carry their own `month`, this is just the view.
  const months = new Set<string>()
  expenses.forEach((e) => months.add(e.month))
  savings.forEach((s) => months.add(s.month))

  const monthlyData = Array.from(months)
    .sort((a, b) => b.localeCompare(a))
    .map((month) => ({
      month,
      expenses: expenses.filter((e) => e.month === month),
      savings: savings.filter((s) => s.month === month)
    }))

  return {
    user: { name: profile?.name || fallbackName },
    monthlyData,
    recurringIncomes,
    incomeInstances,
    debts,
    installments,
    version: 2
  }
}
