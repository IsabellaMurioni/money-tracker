'use client'

import { MoreHorizontal } from 'lucide-react'
import { SECTION_NAV_ITEMS, type SectionKey } from '@/lib/sections'
import { cn } from '@/lib/utils'

// The mobile-only persistent floating nav (md:hidden - Sidebar takes over
// desktop/tablet, see dashboard.tsx). Switches which section dashboard.tsx
// renders (see lib/sections.ts) - same real-section model as Sidebar, capped
// to 4 primary destinations plus a "Mas" overflow (Gastos/Ahorros - see
// mobile-more-sheet.tsx) per the mobile brief's "4-5 primary destinations max".
const PRIMARY_KEYS: SectionKey[] = ['balance', 'income', 'debts', 'transactions']
const PRIMARY_ITEMS = SECTION_NAV_ITEMS.filter((item) => PRIMARY_KEYS.includes(item.key))
const MORE_KEYS: SectionKey[] = ['expenses', 'savings']

interface BottomNavProps {
  activeSection: SectionKey
  onSelectSection: (key: SectionKey) => void
  onMoreClick: () => void
}

export function BottomNav({ activeSection, onSelectSection, onMoreClick }: BottomNavProps) {
  const moreActive = MORE_KEYS.includes(activeSection)

  return (
    <nav
      aria-label="Navegacion principal"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 md:hidden"
    >
      {/* Floating pill: dark translucent surface + blur + subtle border, per
          the "floating system layer" brief - not a flat edge-to-edge bar. */}
      <div className="mx-3 mb-3 flex items-stretch justify-between rounded-2xl border border-border/60 bg-surface-glass px-1 py-1.5 shadow-lg backdrop-blur-md">
        {PRIMARY_ITEMS.map((item) => {
          const isActive = activeSection === item.key
          const Icon = item.icon
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectSection(item.key)}
              aria-current={isActive ? 'page' : undefined}
              className="press-scale flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5"
            >
              <span
                className={cn(
                  'nav-icon flex h-8 w-8 items-center justify-center rounded-full',
                  isActive && 'nav-icon-active bg-surface-violet'
                )}
              >
                <Icon className={cn('h-5 w-5', isActive ? 'text-accent' : 'text-muted-foreground')} />
              </span>
              <span className={cn('text-nav-label', isActive ? 'text-accent' : 'text-muted-foreground')}>
                {item.label}
              </span>
            </button>
          )
        })}

        <button
          type="button"
          onClick={onMoreClick}
          aria-current={moreActive ? 'page' : undefined}
          className="press-scale flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5"
        >
          <span
            className={cn(
              'nav-icon flex h-8 w-8 items-center justify-center rounded-full',
              moreActive && 'nav-icon-active bg-surface-violet'
            )}
          >
            <MoreHorizontal className={cn('h-5 w-5', moreActive ? 'text-accent' : 'text-muted-foreground')} />
          </span>
          <span className={cn('text-nav-label', moreActive ? 'text-accent' : 'text-muted-foreground')}>
            Mas
          </span>
        </button>
      </div>
    </nav>
  )
}
