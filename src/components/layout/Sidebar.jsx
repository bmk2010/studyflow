import { NavLink, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  ChevronLeft,
  LayoutDashboard,
  Library,
  ListChecks,
  Play,
  Settings,
  Target,
  Timer,
  Trophy,
  X,
} from 'lucide-react'
import { cn } from '../../lib/utils.js'
import { useData } from '../../context/DataContext.jsx'
import ProgressBar from '../ui/ProgressBar.jsx'

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/timer', label: 'Focus Timer', icon: Timer },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/subjects', label: 'Subjects', icon: Library },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/achievements', label: 'Achievements', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function Brand({ collapsed }) {
  return (
    <div className="flex h-16 items-center gap-2.5 px-4">
      <img src="./logo.png" alt="StudyFlow" className="size-9 shrink-0 rounded-xl object-cover shadow-[0_8px_24px_-10px_rgba(124,108,255,0.55)]" />
      <div className={cn('min-w-0', collapsed && 'lg:hidden')}>
        <p className="truncate text-[15px] font-semibold tracking-[-0.02em] text-mist-100">StudyFlow</p>
        <p className="truncate text-[10.5px] font-medium uppercase tracking-[0.14em] text-mist-600">Focus workspace</p>
      </div>
    </div>
  )
}

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const { stats } = useData()
  const navigate = useNavigate()
  const goalPercent = stats.todayGoalPercent

  return (
    <>
      <div
        onClick={onCloseMobile}
        aria-hidden
        className={cn(
          'fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-line/[0.06] bg-ink-900/90 backdrop-blur-2xl',
          'transition-[transform,width] duration-300 ease-out lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
          collapsed ? 'lg:w-[78px]' : 'lg:w-[260px]',
        )}
      >
        <div className="flex items-center justify-between">
          <Brand collapsed={collapsed} />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="mr-2 grid size-9 shrink-0 place-items-center rounded-xl text-mist-400 transition hover:bg-line/[0.06] hover:text-mist-100 active:scale-95 lg:hidden"
          >
            <X className="size-[18px]" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4 pt-2">
          <p className={cn('px-2.5 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-mist-600', collapsed && 'lg:hidden')}>
            Workspace
          </p>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'group relative flex h-10 items-center gap-3 rounded-xl px-2.5 text-[13.5px] font-medium transition-all duration-200',
                  collapsed && 'lg:justify-center lg:px-0',
                  isActive
                    ? 'bg-brand-500/[0.13] text-brand-300'
                    : 'text-mist-400 hover:bg-line/[0.04] hover:text-mist-100',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-brand-400 transition-opacity',
                      isActive ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                  <item.icon className={cn('size-[18px] shrink-0 transition-colors', isActive ? 'text-brand-400' : 'text-mist-500 group-hover:text-mist-300')} />
                  <span className={cn('truncate', collapsed && 'lg:hidden')}>{item.label}</span>
                  {item.label === 'Tasks' && stats.openTasks > 0 && (
                    <span
                      className={cn(
                        'ml-auto rounded-md bg-line/[0.06] px-1.5 py-0.5 text-[10.5px] font-semibold text-mist-400',
                        collapsed && 'lg:hidden',
                      )}
                    >
                      {stats.openTasks}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-line/[0.06] p-3">
          <button
            type="button"
            onClick={() => navigate('/timer')}
            title="Start a focus session"
            className={cn(
              'mx-auto hidden size-10 place-items-center rounded-xl bg-brand-500 text-white transition hover:bg-brand-400 active:scale-95 lg:grid',
              !collapsed && 'lg:hidden',
            )}
          >
            <Play className="size-4 fill-current" />
          </button>
          <div className={cn('rounded-2xl border border-line/[0.06] bg-line/[0.025] p-3.5', collapsed && 'lg:hidden')}>
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="font-medium text-mist-400">Daily goal</span>
              <span className="font-semibold text-mist-200">{goalPercent}%</span>
            </div>
            <ProgressBar value={goalPercent} height="h-1.5" className="mt-2" />
            <p className="mt-2 text-[11px] text-mist-600">
              {Math.round(stats.todayMinutes)} of {stats.dailyGoal} min today
            </p>
            <button
              type="button"
              onClick={() => navigate('/timer')}
              className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 text-[12.5px] font-semibold text-white transition hover:bg-brand-400 active:scale-[0.98]"
            >
              <Play className="size-3.5 fill-current" />
              Start focus
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="mt-3 hidden h-8 w-full items-center justify-center gap-2 rounded-lg text-[11.5px] font-medium text-mist-600 transition hover:bg-line/[0.04] hover:text-mist-300 lg:flex"
          >
            <ChevronLeft className={cn('size-3.5 transition-transform duration-300', collapsed && 'rotate-180')} />
            {!collapsed && 'Collapse'}
          </button>
        </div>
      </aside>
    </>
  )
}
