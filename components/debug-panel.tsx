'use client'

import { useState } from 'react'
import { Bug, ChevronDown, ChevronUp, Trash2, CheckCircle, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import type { AppData } from '@/types'
import { formatCurrency, formatMonth, getMonthFromDate } from '@/utils/helpers'

interface DebugPanelProps {
  data: AppData | null
  selectedMonth: string
  onClearAllData: () => void
}

interface VerificationResult {
  name: string
  status: 'pass' | 'fail' | 'warning'
  message: string
  details?: string[]
}

export function DebugPanel({ data, selectedMonth, onClearAllData }: DebugPanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [showRawData, setShowRawData] = useState(false)

  // Run verifications
  const runVerifications = (): VerificationResult[] => {
    const results: VerificationResult[] = []

    // 1. Check if data exists
    if (!data) {
      results.push({
        name: 'Datos cargados',
        status: 'fail',
        message: 'No se pudieron cargar los datos'
      })
      return results
    }

    results.push({
      name: 'Datos cargados',
      status: 'pass',
      message: 'Los datos se cargaron correctamente'
    })

    // 2. Check data integrity - transactions match their months
    const monthMismatches: string[] = []
    
    for (const monthData of data.monthlyData) {
      for (const expense of monthData.expenses) {
        const expectedMonth = getMonthFromDate(expense.date)
        if (expectedMonth !== monthData.month) {
          monthMismatches.push(
            `Gasto "${expense.description || 'Sin desc'}" con fecha ${expense.date} esta en mes ${monthData.month} pero deberia estar en ${expectedMonth}`
          )
        }
      }
      for (const income of monthData.incomes) {
        const expectedMonth = getMonthFromDate(income.date)
        if (expectedMonth !== monthData.month) {
          monthMismatches.push(
            `Ingreso "${income.description || income.type}" con fecha ${income.date} esta en mes ${monthData.month} pero deberia estar en ${expectedMonth}`
          )
        }
      }
      for (const saving of monthData.savings) {
        const expectedMonth = getMonthFromDate(saving.date)
        if (expectedMonth !== monthData.month) {
          monthMismatches.push(
            `Ahorro "${saving.description || 'Sin desc'}" con fecha ${saving.date} esta en mes ${monthData.month} pero deberia estar en ${expectedMonth}`
          )
        }
      }
    }

    if (monthMismatches.length > 0) {
      results.push({
        name: 'Integridad de meses',
        status: 'fail',
        message: `${monthMismatches.length} transaccion(es) en meses incorrectos`,
        details: monthMismatches
      })
    } else {
      results.push({
        name: 'Integridad de meses',
        status: 'pass',
        message: 'Todas las transacciones estan en sus meses correctos'
      })
    }

    // 3. Check for duplicate IDs
    const allIds = new Set<string>()
    const duplicateIds: string[] = []

    for (const monthData of data.monthlyData) {
      const checkIds = (items: { id: string }[], type: string) => {
        for (const item of items) {
          if (allIds.has(item.id)) {
            duplicateIds.push(`${type}: ${item.id}`)
          }
          allIds.add(item.id)
        }
      }
      checkIds(monthData.expenses, 'Gasto')
      checkIds(monthData.incomes, 'Ingreso')
      checkIds(monthData.savings, 'Ahorro')
    }

    if (duplicateIds.length > 0) {
      results.push({
        name: 'IDs unicos',
        status: 'fail',
        message: `${duplicateIds.length} ID(s) duplicado(s)`,
        details: duplicateIds
      })
    } else {
      results.push({
        name: 'IDs unicos',
        status: 'pass',
        message: 'Todos los IDs son unicos'
      })
    }

    // 4. Check for negative amounts
    const negativeAmounts: string[] = []
    
    for (const monthData of data.monthlyData) {
      for (const expense of monthData.expenses) {
        if (expense.amount <= 0) {
          negativeAmounts.push(`Gasto en ${monthData.month}: ${expense.amount}`)
        }
      }
      for (const income of monthData.incomes) {
        if (income.amount <= 0) {
          negativeAmounts.push(`Ingreso en ${monthData.month}: ${income.amount}`)
        }
      }
      for (const saving of monthData.savings) {
        if (saving.amount <= 0) {
          negativeAmounts.push(`Ahorro en ${monthData.month}: ${saving.amount}`)
        }
      }
    }

    if (negativeAmounts.length > 0) {
      results.push({
        name: 'Montos validos',
        status: 'warning',
        message: `${negativeAmounts.length} monto(s) invalido(s)`,
        details: negativeAmounts
      })
    } else {
      results.push({
        name: 'Montos validos',
        status: 'pass',
        message: 'Todos los montos son positivos'
      })
    }

    // 5. Check current month selection
    const currentMonthData = data.monthlyData.find(m => m.month === selectedMonth)
    
    results.push({
      name: 'Mes seleccionado',
      status: currentMonthData ? 'pass' : 'warning',
      message: currentMonthData 
        ? `${formatMonth(selectedMonth)} tiene datos` 
        : `${formatMonth(selectedMonth)} no tiene datos aun`
    })

    return results
  }

  const verifications = runVerifications()
  const hasErrors = verifications.some(v => v.status === 'fail')
  const hasWarnings = verifications.some(v => v.status === 'warning')

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="border-dashed border-muted-foreground/30">
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-secondary/50 transition-colors pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Bug className="h-4 w-4" />
                Panel de Verificaciones
                {hasErrors && (
                  <span className="flex items-center gap-1 text-destructive text-sm font-normal">
                    <AlertCircle className="h-3 w-3" />
                    Errores
                  </span>
                )}
                {!hasErrors && hasWarnings && (
                  <span className="flex items-center gap-1 text-warning text-sm font-normal">
                    <AlertCircle className="h-3 w-3" />
                    Advertencias
                  </span>
                )}
                {!hasErrors && !hasWarnings && (
                  <span className="flex items-center gap-1 text-success text-sm font-normal">
                    <CheckCircle className="h-3 w-3" />
                    OK
                  </span>
                )}
              </CardTitle>
              {isOpen ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <CardContent className="pt-0 space-y-4">
            {/* Verification Results */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-muted-foreground">Resultados de verificacion</h4>
              <div className="space-y-2">
                {verifications.map((v, i) => (
                  <div key={i} className="p-3 rounded-lg bg-secondary/50">
                    <div className="flex items-center gap-2">
                      {v.status === 'pass' && <CheckCircle className="h-4 w-4 text-success" />}
                      {v.status === 'fail' && <AlertCircle className="h-4 w-4 text-destructive" />}
                      {v.status === 'warning' && <AlertCircle className="h-4 w-4 text-warning" />}
                      <span className="font-medium text-sm">{v.name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{v.message}</p>
                    {v.details && v.details.length > 0 && (
                      <div className="mt-2 p-2 rounded bg-background text-xs font-mono space-y-1 max-h-32 overflow-y-auto">
                        {v.details.map((d, j) => (
                          <div key={j} className="text-destructive">{d}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Data Summary */}
            {data && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-muted-foreground">Resumen de datos</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
                  <div className="p-2 rounded bg-secondary/50">
                    <div className="text-muted-foreground text-xs">Meses con datos</div>
                    <div className="font-medium">{data.monthlyData.length}</div>
                  </div>
                  <div className="p-2 rounded bg-secondary/50">
                    <div className="text-muted-foreground text-xs">Total gastos</div>
                    <div className="font-medium">
                      {data.monthlyData.reduce((sum, m) => sum + m.expenses.length, 0)}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-secondary/50">
                    <div className="text-muted-foreground text-xs">Total ingresos</div>
                    <div className="font-medium">
                      {data.monthlyData.reduce((sum, m) => sum + m.incomes.length, 0)}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-secondary/50">
                    <div className="text-muted-foreground text-xs">Total ahorros</div>
                    <div className="font-medium">
                      {data.monthlyData.reduce((sum, m) => sum + m.savings.length, 0)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Raw Data Toggle */}
            <div className="space-y-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowRawData(!showRawData)}
                className="text-xs bg-transparent"
              >
                {showRawData ? 'Ocultar datos raw' : 'Ver datos raw'}
              </Button>
              
              {showRawData && data && (
                <div className="p-3 rounded-lg bg-background border text-xs font-mono overflow-x-auto max-h-64 overflow-y-auto">
                  <pre>{JSON.stringify(data, null, 2)}</pre>
                </div>
              )}
            </div>

            {/* Clear Data Button */}
            <div className="pt-2 border-t border-border">
              <Button 
                variant="destructive" 
                size="sm"
                onClick={onClearAllData}
                className="gap-2"
              >
                <Trash2 className="h-3 w-3" />
                Borrar todos los datos
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                Esto eliminara todos los datos guardados. Esta accion no se puede deshacer.
              </p>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
