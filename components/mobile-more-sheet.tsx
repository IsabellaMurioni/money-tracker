'use client'

import { TrendingDown, PiggyBank, LogOut } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { SectionKey } from '@/lib/sections'

interface MobileMoreSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectSection: (key: SectionKey) => void
  userEmail?: string | null
  onLogout?: () => void
}

// The overflow surface for mobile: sections that don't fit in the 4-item
// bottom nav (Gastos, Ahorros) plus session actions - opened both from
// BottomNav's "Mas" tab and from MobileHeader's account button (see
// dashboard.tsx, which owns the single `open` state so either trigger opens
// the exact same sheet rather than two divergent menus). Sync status is
// intentionally not shown here (UI-only removal - see dashboard.tsx).
export function MobileMoreSheet({ open, onOpenChange, onSelectSection, userEmail, onLogout }: MobileMoreSheetProps) {
  const goTo = (key: SectionKey) => {
    onOpenChange(false)
    onSelectSection(key)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl border-border/60 bg-surface-glass pb-safe backdrop-blur-md">
        <SheetHeader className="pb-0">
          <SheetTitle className="text-section-title">Mas</SheetTitle>
        </SheetHeader>

        <div className="grid grid-cols-2 gap-3 px-4">
          <button
            type="button"
            onClick={() => goTo('expenses')}
            className="press-scale flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 text-center transition-colors duration-base hover:border-muted-foreground/30"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
              <TrendingDown className="h-5 w-5" />
            </span>
            <span className="text-nav-label">Gastos</span>
          </button>
          <button
            type="button"
            onClick={() => goTo('savings')}
            className="press-scale flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 text-center transition-colors duration-base hover:border-muted-foreground/30"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-chart-1/15 text-chart-1">
              <PiggyBank className="h-5 w-5" />
            </span>
            <span className="text-nav-label">Ahorros</span>
          </button>
        </div>

        <div className="mt-2 space-y-3 border-t border-border px-4 pt-4 pb-4">
          {userEmail && (
            <p className="truncate text-sm font-medium text-foreground">{userEmail}</p>
          )}
          {onLogout && (
            <button
              type="button"
              onClick={() => { onOpenChange(false); onLogout() }}
              className="press-scale flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-medium text-muted-foreground transition-colors duration-base hover:border-destructive/40 hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesion
            </button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
