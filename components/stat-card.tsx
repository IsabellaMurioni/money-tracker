'use client'

import React from "react"

import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string
  subtitle?: string
  icon?: React.ReactNode
  trend?: 'up' | 'down' | 'neutral'
  variant?: 'default' | 'balance'
  className?: string
}

export function StatCard({ title, value, subtitle, icon, trend, variant = 'default', className }: StatCardProps) {
  return (
    <div className={cn(
      "rounded-xl border p-5 transition-all duration-200",
      variant === 'balance' 
        ? "border-chart-2/40 bg-gradient-to-br from-chart-2/20 to-chart-2/5" 
        : "border-border bg-card hover:border-muted-foreground/30",
      className
    )}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className={cn(
            "text-2xl font-semibold tracking-tight",
            trend === 'up' && "text-success",
            trend === 'down' && "text-destructive"
          )}>
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        {icon && (
          <div className={cn(
            "rounded-lg p-2",
            variant === 'balance' 
              ? "bg-chart-2/30 text-chart-2" 
              : "bg-secondary text-muted-foreground"
          )}>
            {icon}
          </div>
        )}
      </div>
    </div>
  )
}
