import type { PaymentWindow } from '@/types'
import { PAYMENT_WINDOW_LABELS } from '@/types'

// Generate unique ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
}

// Format currency in ARS
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount)
}

// Get current month key (YYYY-MM format)
export function getCurrentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

// Today as YYYY-MM-DD (local time, no timezone surprises)
export function getTodayString(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

// Format month for display, e.g. "agosto 2026"
export function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-')
  const date = new Date(parseInt(year), parseInt(month) - 1)
  return date.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
}

// Format date for display
// Parse manually to avoid timezone issues
export function formatDate(dateString: string): string {
  const [year, month, day] = dateString.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

// Format date with year for display
export function formatDateLong(dateString: string): string {
  const [year, month, day] = dateString.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
}

// Get month key from date string (YYYY-MM-DD format)
// IMPORTANT: Parse manually to avoid timezone issues
export function getMonthFromDate(dateString: string): string {
  const [year, month] = dateString.split('-')
  return `${year}-${month}`
}

// Get month number (1-12) from a month key
export function getMonthNumber(monthKey: string): number {
  return parseInt(monthKey.split('-')[1], 10)
}

// Compare two month keys chronologically (-1, 0, 1)
export function compareMonthKeys(a: string, b: string): number {
  return a.localeCompare(b)
}

// Shift a YYYY-MM month key by n months (n can be negative)
export function shiftMonthKey(monthKey: string, n: number): string {
  const [year, month] = monthKey.split('-').map(Number)
  const date = new Date(year, month - 1 + n, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

// Days in a given month (1-indexed month)
function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

// Shift a YYYY-MM-DD date by n months, clamping the day to the target month length
export function shiftDateByMonths(dateString: string, n: number): string {
  const [year, month, day] = dateString.split('-').map(Number)
  const target = new Date(year, month - 1 + n, 1)
  const targetYear = target.getFullYear()
  const targetMonth = target.getMonth() + 1
  const clampedDay = Math.min(day, daysInMonth(targetYear, targetMonth))
  return `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`
}

// Compute the expected payment date (YYYY-MM-DD) for a given month + payment window
export function computeExpectedDate(monthKey: string, paymentWindow: PaymentWindow, expectedDay?: number): string {
  const [year, month] = monthKey.split('-').map(Number)
  const lastDay = daysInMonth(year, month)

  let day: number
  switch (paymentWindow) {
    case 'first-week': day = 7; break
    case 'second-week': day = 14; break
    case 'third-week': day = 21; break
    case 'fourth-week': day = 28; break
    case 'specific-day': day = expectedDay || 1; break
    default: day = 7
  }

  day = Math.min(Math.max(day, 1), lastDay)
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

// Human label for a payment window (specific-day includes the day number)
export function getPaymentWindowLabel(paymentWindow: PaymentWindow, expectedDay?: number): string {
  if (paymentWindow === 'specific-day' && expectedDay) {
    return `Dia ${expectedDay} de cada mes`
  }
  return PAYMENT_WINDOW_LABELS[paymentWindow]
}

// Is a given YYYY-MM-DD date in the past relative to today?
export function isDateOverdue(dateString: string): boolean {
  return dateString < getTodayString()
}

// Month name short list for month-picker UI
export const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
]

// Month name only, no year, e.g. "Septiembre" - used in tables/lists where
// the month already implies "this debt's schedule" context.
export function formatMonthName(monthKey: string): string {
  return MONTH_NAMES[getMonthNumber(monthKey) - 1] || monthKey
}

// "Agosto 2026" - clean title-case month + year, no "de", for the big
// prominent month heading at the top of the dashboard.
export function formatMonthTitle(monthKey: string): string {
  const [year] = monthKey.split('-')
  return `${formatMonthName(monthKey)} ${year}`
}
