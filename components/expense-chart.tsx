'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import type { ExpenseCategory } from '@/types'
import { CATEGORY_LABELS } from '@/types'
import { formatCurrency } from '@/utils/helpers'
import { cn } from '@/lib/utils'

const CHART_COLORS: Record<ExpenseCategory, string> = {
  'facultad': 'hsl(250, 60%, 55%)',
  'comida': 'hsl(165, 50%, 50%)',
  'gastos-extra': 'hsl(85, 60%, 55%)',
  'salidas': 'hsl(330, 60%, 55%)',
  'transporte': 'hsl(30, 70%, 55%)',
  'servicios': 'hsl(250, 40%, 65%)',
  'salud': 'hsl(165, 35%, 65%)',
  'otro': 'hsl(0, 0%, 55%)'
}

const CATEGORY_BG_COLORS: Record<ExpenseCategory, string> = {
  'facultad': 'bg-chart-1',
  'comida': 'bg-chart-2',
  'gastos-extra': 'bg-chart-3',
  'salidas': 'bg-chart-4',
  'transporte': 'bg-chart-5',
  'servicios': 'bg-chart-1',
  'salud': 'bg-chart-2',
  'otro': 'bg-chart-3'
}

interface ExpenseChartProps {
  expensesByCategory: Record<string, number>
  className?: string
}

export function ExpenseChart({ expensesByCategory, className }: ExpenseChartProps) {
  const data = (Object.keys(CATEGORY_LABELS) as ExpenseCategory[])
    .filter(cat => expensesByCategory[cat] > 0)
    .map(cat => ({
      name: CATEGORY_LABELS[cat],
      value: expensesByCategory[cat],
      category: cat
    }))

  const total = Object.values(expensesByCategory).reduce((sum, val) => sum + val, 0)

  if (data.length === 0) {
    return (
      <div className={cn("flex flex-col items-center justify-center py-8", className)}>
        <p className="text-sm text-muted-foreground">No hay gastos registrados</p>
      </div>
    )
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={4}
              dataKey="value"
              strokeWidth={0}
            >
              {data.map((entry) => (
                <Cell 
                  key={entry.category} 
                  fill={CHART_COLORS[entry.category]}
                />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload
                  return (
                    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-lg">
                      <p className="text-sm font-medium">{data.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatCurrency(data.value)}
                      </p>
                    </div>
                  )
                }
                return null
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map(cat => {
          const amount = expensesByCategory[cat] || 0
          const percentage = total > 0 ? ((amount / total) * 100).toFixed(0) : 0
          
          return (
            <div key={cat} className="flex items-center gap-2 rounded-lg bg-secondary/30 px-3 py-2">
              <div className={cn("h-2 w-2 rounded-full", CATEGORY_BG_COLORS[cat])} />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground truncate">{CATEGORY_LABELS[cat]}</p>
                <p className="text-sm font-medium">{formatCurrency(amount)}</p>
              </div>
              <span className="text-xs text-muted-foreground">{percentage}%</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
