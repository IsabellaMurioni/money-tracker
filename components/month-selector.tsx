'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatMonthTitle, getCurrentMonth, shiftMonthKey, compareMonthKeys } from '@/utils/helpers'
import { cn } from '@/lib/utils'

interface MonthSelectorProps {
  selectedMonth: string
  onMonthChange: (month: string) => void
  /** Small variant for the sticky mobile header - same navigation logic,
   *  far less vertical space. The default (larger) variant is Balance's own
   *  left-aligned header; this is for "always visible while scrolling"
   *  context on every other section, not a replacement for it. */
  compact?: boolean
}

// Allow browsing 24 months back and 12 months forward from today, so future
// recurring income (and past history) is always reachable.
const MONTHS_BACK = 24
const MONTHS_FORWARD = 12

// The selected month is the main context for the entire dashboard: it's now
// the header of the "month panel" that visually contains the hero balance
// card right beneath it (see components/dashboard.tsx), so everything below
// reads as belonging to this specific month rather than floating separately.
export function MonthSelector({ selectedMonth, onMonthChange, compact = false }: MonthSelectorProps) {
  const currentMonth = getCurrentMonth()
  const minMonth = shiftMonthKey(currentMonth, -MONTHS_BACK)
  const maxMonth = shiftMonthKey(currentMonth, MONTHS_FORWARD)

  const goToPrevious = () => {
    const prev = shiftMonthKey(selectedMonth, -1)
    if (compareMonthKeys(prev, minMonth) >= 0) onMonthChange(prev)
  }

  const goToNext = () => {
    const next = shiftMonthKey(selectedMonth, 1)
    if (compareMonthKeys(next, maxMonth) <= 0) onMonthChange(next)
  }

  const goToCurrent = () => onMonthChange(currentMonth)

  const isCurrent = selectedMonth === currentMonth
  const canGoPrevious = compareMonthKeys(selectedMonth, minMonth) > 0
  const canGoNext = compareMonthKeys(selectedMonth, maxMonth) < 0

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={goToPrevious}
          disabled={!canGoPrevious}
          aria-label="Mes anterior"
          className="press-scale flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={!isCurrent ? goToCurrent : undefined}
          className={cn(
            'flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-semibold capitalize tracking-tight transition-colors',
            !isCurrent && 'press-scale text-accent'
          )}
          title={!isCurrent ? 'Volver al mes actual' : undefined}
        >
          {formatMonthTitle(selectedMonth)}
          {!isCurrent && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={goToNext}
          disabled={!canGoNext}
          aria-label="Mes siguiente"
          className="press-scale flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    )
  }

  // The default (non-compact) variant is Balance-exclusive (every other
  // consumer uses `compact`). Left-aligned, not centered - the month is
  // CONTEXT for the financial content below it, not the page's hero
  // element, so it reads as a header (title + inline arrows + a small
  // secondary line), not a full-width centered statement. See
  // components/dashboard.tsx for how this sits beside the quick-add actions.
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex items-center gap-2">
        {/* h2, not h1 - Balance has its own (visually-hidden) h1, see
            dashboard.tsx; this is a heading within that page. key=
            {selectedMonth} + animate-scale-in gives the new month a small,
            distinct "this value changed" motion instead of snapping
            instantly. */}
        <h2
          key={selectedMonth}
          className="animate-scale-in text-3xl font-bold capitalize leading-none tracking-tight sm:text-4xl"
        >
          {formatMonthTitle(selectedMonth)}
        </h2>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={goToPrevious}
            disabled={!canGoPrevious}
            aria-label="Mes anterior"
            className="press-scale flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-base hover:bg-purple/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goToNext}
            disabled={!canGoNext}
            aria-label="Mes siguiente"
            className="press-scale flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-base hover:bg-purple/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {!isCurrent ? (
        <button
          onClick={goToCurrent}
          className="press-scale flex items-center gap-1.5 rounded-full px-1 py-0.5 text-xs font-medium text-purple-light transition-colors duration-base hover:text-purple-light/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-purple" />
          Volver al mes actual
        </button>
      ) : (
        <span className="px-1 text-xs font-medium text-muted-foreground">Mes actual</span>
      )}
    </div>
  )
}
