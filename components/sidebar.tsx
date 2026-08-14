'use client'

import { LogOut, Wallet } from 'lucide-react'
import { SECTION_NAV_ITEMS, type SectionKey } from '@/lib/sections'
import { cn } from '@/lib/utils'

// The desktop-only persistent nav rail (see dashboard.tsx - hidden below the
// md: breakpoint, where MobileHeader/BottomNav take over). This is now the
// PRIMARY navigation system for the desktop experience: each item switches
// which section dashboard.tsx renders (see lib/sections.ts) rather than
// scrolling within one shared page - so the active state below is a real
// "which page am I on" indicator, not a scroll-position guess.
interface SidebarProps {
  activeSection: SectionKey
  onSelectSection: (key: SectionKey) => void
  userName: string
  userEmail?: string | null
  onLogout?: () => void
}

export function Sidebar({ activeSection, onSelectSection, userName, userEmail, onLogout }: SidebarProps) {
  return (
    <aside className="relative hidden shrink-0 md:sticky md:top-0 md:flex md:h-screen md:w-64 md:flex-col md:border-r md:border-sidebar-border md:bg-sidebar lg:w-72">
      {/* Subtle violet atmosphere - contained to the sidebar, not the global
          glow (which is positioned top-center and wouldn't reach the left
          edge). Same gradient recipe as the rest of the brand system. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-[0.10]"
        style={{ background: 'var(--gradient-ambient-primary)' }}
      />

      {/* Brand */}
      <div className="relative flex items-center gap-2.5 px-6 py-7">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <Wallet />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-sidebar-foreground">Control de Gastos</p>
          <p className="truncate text-xs text-muted-foreground">Gestion financiera personal</p>
        </div>
      </div>

      {/* Primary navigation - premium/editorial: larger label type, generous
          row height (comfortable click target, ~48px), clear vertical
          rhythm. Apple-like hover/active: smooth background + soft purple
          glow + a slight horizontal shift, no bounce, no neon. */}
      <nav className="relative flex-1 space-y-1.5 overflow-y-auto px-4 py-2" aria-label="Secciones del panel">
        {SECTION_NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.key
          const Icon = item.icon
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectSection(item.key)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'group relative flex w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-left transition-all duration-base ease-premium',
                'hover:translate-x-0.5',
                isActive
                  ? 'translate-x-0.5 bg-purple/12 text-foreground shadow-glow-purple-sm backdrop-blur-sm'
                  : 'text-muted-foreground hover:bg-purple/6 hover:text-foreground'
              )}
            >
              {/* Left indicator bar - restrained, not a big block */}
              <span
                className={cn(
                  'absolute left-0 top-1/2 h-6 w-0.75 -translate-y-1/2 rounded-full bg-purple transition-opacity duration-base',
                  isActive ? 'opacity-100' : 'opacity-0'
                )}
                aria-hidden="true"
              />
              <span className={cn('nav-icon flex shrink-0 items-center justify-center', isActive ? 'nav-icon-active text-purple-light' : 'text-muted-foreground group-hover:text-foreground')}>
                <Icon className="h-5 w-5" />
              </span>
              <span className={cn('truncate text-[15px] font-medium tracking-tight', isActive && 'font-semibold')}>
                {item.label}
              </span>
            </button>
          )
        })}
      </nav>

      {/* Account area - sync status intentionally removed (UI-only removal;
          the underlying sync logic in hooks/use-expense-data.ts is untouched). */}
      <div className="relative border-t border-sidebar-border px-4 py-4">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple text-white">
            <span className="text-xs font-semibold">{(userEmail || userName || '?').charAt(0).toUpperCase()}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-sidebar-foreground">{userEmail || userName}</p>
          </div>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Cerrar sesion"
              title="Cerrar sesion"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-fast hover:bg-sidebar-accent hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
