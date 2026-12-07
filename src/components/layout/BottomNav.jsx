import { NavLink } from 'react-router-dom'
import { BarChart3, LayoutDashboard, ListChecks, Menu, Timer } from 'lucide-react'
import { cn } from '../../lib/utils.js'

const ITEMS = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/timer', label: 'Timer', icon: Timer },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/analytics', label: 'Stats', icon: BarChart3 },
]

export default function BottomNav({ onOpenMenu }) {
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line/[0.08] bg-ink-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl lg:hidden"
    >
      <div className="mx-auto flex h-16 max-w-lg items-stretch gap-1 px-2">
        {ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[10.5px] font-medium transition-colors active:scale-95',
                isActive ? 'text-brand-300' : 'text-mist-500 hover:text-mist-200',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    'grid h-7 w-11 place-items-center rounded-lg transition-colors',
                    isActive && 'bg-brand-500/12',
                  )}
                >
                  <item.icon className="size-[19px]" />
                </span>
                <span className="truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[10.5px] font-medium text-mist-500 transition-colors hover:text-mist-200 active:scale-95"
        >
          <span className="grid h-7 w-11 place-items-center rounded-lg">
            <Menu className="size-[19px]" />
          </span>
          <span>More</span>
        </button>
      </div>
    </nav>
  )
}
