'use client'

import { User, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SyncStatusIndicator, type SyncStatus } from '@/components/sync-status-indicator'

interface HeaderProps {
  userName: string
  userEmail?: string | null
  onLogout?: () => void
  syncStatus?: SyncStatus
}

export function Header({ userName, userEmail, onLogout, syncStatus }: HeaderProps) {
  return (
    // md:hidden - the Sidebar (see components/sidebar.tsx) takes over brand/
    // nav/account duties on desktop/tablet at the same breakpoint. Mobile
    // keeps this exact header, untouched, per Phase 2 scope.
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10 md:hidden">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">Control de Gastos</h1>
            <p className="hidden text-sm text-muted-foreground sm:block">Gestion financiera personal</p>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            {syncStatus && <SyncStatusIndicator status={syncStatus} />}
            <div className="text-right hidden lg:block">
              <p className="text-sm font-medium truncate max-w-[180px]">{userEmail || userName}</p>
              <p className="text-xs text-muted-foreground">Usuario activo</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple text-white shrink-0" aria-hidden="true">
              <User className="h-5 w-5" />
            </div>
            {onLogout && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onLogout}
                aria-label="Cerrar sesion"
                title="Cerrar sesion"
                className="h-10 w-10 text-muted-foreground hover:text-destructive"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
