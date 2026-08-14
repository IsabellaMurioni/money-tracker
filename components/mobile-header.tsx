'use client'

import { User } from 'lucide-react'
import { MonthSelector } from '@/components/month-selector'

interface MobileHeaderProps {
  selectedMonth: string
  onMonthChange: (month: string) => void
  onAccountTap?: () => void
}

// The mobile-only sticky header (md:hidden - see dashboard.tsx). Deliberately
// NOT a shrunk copy of a desktop header: it leads with the month, because on
// a small screen "what am I even looking at" is the thing that needs to stay
// visible while scrolling. Sync status is intentionally not shown here (UI-
// only removal - the underlying sync logic in hooks/use-expense-data.ts is
// untouched, see dashboard.tsx).
export function MobileHeader({ selectedMonth, onMonthChange, onAccountTap }: MobileHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-surface-glass pt-safe backdrop-blur-md md:hidden">
      <div className="flex h-14 items-center justify-between gap-2 px-3">
        <MonthSelector selectedMonth={selectedMonth} onMonthChange={onMonthChange} compact />
        <button
          type="button"
          onClick={onAccountTap}
          aria-label="Cuenta y mas opciones"
          className="press-scale flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple text-white"
        >
          <User className="h-4 w-4" />
        </button>
      </div>
    </header>
  )
}
