'use client'

import { Check, CloudOff, AlertTriangle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error'

const CONFIG: Record<SyncStatus, { label: string; icon: typeof Check; className: string }> = {
  synced: { label: 'Sincronizado', icon: Check, className: 'text-success bg-success/10' },
  syncing: { label: 'Sincronizando...', icon: Loader2, className: 'text-muted-foreground bg-secondary/50' },
  offline: { label: 'Sin conexion', icon: CloudOff, className: 'text-warning bg-warning/10' },
  error: { label: 'Error de sincronizacion', icon: AlertTriangle, className: 'text-destructive bg-destructive/10' }
}

// Small always-visible indicator of whether the last change actually made
// it to the database. A failed write must never look like it succeeded -
// this is the visible half of that guarantee (see use-expense-data.ts for
// the resync-on-failure behavior).
export function SyncStatusIndicator({ status }: { status: SyncStatus }) {
  const { label, icon: Icon, className } = CONFIG[status]

  return (
    <div
      className={cn('hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:flex', className)}
      title={label}
    >
      <Icon className={cn('h-3.5 w-3.5', status === 'syncing' && 'animate-spin')} />
      <span className="hidden md:inline">{label}</span>
    </div>
  )
}
