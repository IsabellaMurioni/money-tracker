'use client'

import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatMonth, getCurrentMonth } from '@/utils/helpers'

interface MonthSelectorProps {
  selectedMonth: string
  onMonthChange: (month: string) => void
  availableMonths: string[]
}

export function MonthSelector({ selectedMonth, onMonthChange, availableMonths }: MonthSelectorProps) {
  const currentMonth = getCurrentMonth()
  
  // Generate list of months (current + past 11 months)
  const months: string[] = []
  const date = new Date()
  for (let i = 0; i < 12; i++) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    months.push(`${year}-${month}`)
    date.setMonth(date.getMonth() - 1)
  }

  const currentIndex = months.indexOf(selectedMonth)
  
  const goToPrevious = () => {
    if (currentIndex < months.length - 1) {
      onMonthChange(months[currentIndex + 1])
    }
  }

  const goToNext = () => {
    if (currentIndex > 0) {
      onMonthChange(months[currentIndex - 1])
    }
  }

  const goToCurrent = () => {
    onMonthChange(currentMonth)
  }

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2">
      <Button
        variant="ghost"
        size="icon"
        onClick={goToPrevious}
        disabled={currentIndex >= months.length - 1}
        className="h-9 w-9 sm:h-8 sm:w-8"
      >
        <ChevronLeft className="h-5 w-5 sm:h-4 sm:w-4" />
        <span className="sr-only">Mes anterior</span>
      </Button>
      
      <button
        onClick={goToCurrent}
        className="flex min-w-[140px] sm:min-w-[160px] items-center justify-center gap-2 rounded-lg bg-secondary px-3 sm:px-4 py-2.5 text-sm font-medium capitalize transition-colors hover:bg-secondary/80"
      >
        <Calendar className="h-4 w-4 text-muted-foreground" />
        <span className="text-center">{formatMonth(selectedMonth)}</span>
      </button>
      
      <Button
        variant="ghost"
        size="icon"
        onClick={goToNext}
        disabled={currentIndex <= 0}
        className="h-9 w-9 sm:h-8 sm:w-8"
      >
        <ChevronRight className="h-5 w-5 sm:h-4 sm:w-4" />
        <span className="sr-only">Mes siguiente</span>
      </Button>
    </div>
  )
}
