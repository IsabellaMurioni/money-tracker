import { Scale, TrendingUp, TrendingDown, PiggyBank, Landmark, Receipt } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

// Real, exclusively-rendered top-level sections of the app - see
// dashboard.tsx, which shows exactly one of these at a time. This replaces
// the earlier scroll-anchor-into-one-long-page navigation model (Sidebar/
// BottomNav used to scroll a shared page into view; now they switch what's
// mounted). Single source of truth for both the desktop Sidebar and the
// mobile BottomNav/MobileMoreSheet, so labels/icons/order can never drift
// between the two surfaces.
export type SectionKey = 'balance' | 'income' | 'expenses' | 'savings' | 'debts' | 'transactions'

export interface SectionNavItem {
  key: SectionKey
  label: string
  icon: LucideIcon
}

export const SECTION_NAV_ITEMS: SectionNavItem[] = [
  { key: 'balance', label: 'Balance', icon: Scale },
  { key: 'income', label: 'Ingresos', icon: TrendingUp },
  { key: 'expenses', label: 'Gastos', icon: TrendingDown },
  { key: 'savings', label: 'Ahorros', icon: PiggyBank },
  { key: 'debts', label: 'Deudas', icon: Landmark },
  { key: 'transactions', label: 'Transacciones', icon: Receipt }
]

export const DEFAULT_SECTION: SectionKey = 'balance'
