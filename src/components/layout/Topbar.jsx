import { Link, useLocation } from 'react-router-dom'
import { Flame, Menu, Moon, Pause, Play, Sun, Timer as TimerIcon } from 'lucide-react'
import { formatClock, formatFullDate } from '../../lib/date.js'
import { useData } from '../../context/DataContext.jsx'
import { useTimer } from '../../context/TimerContext.jsx'
import { useTheme } from '../../context/ThemeContext.jsx'
import { NAV_ITEMS } from './Sidebar.jsx'
import { cn } from '../../lib/utils.js'

export default function Topbar({ onOpenMenu }) {
  const { pathname } = useLocation()
  const { stats } = useData()
  const { timer, elapsedMs, remainingMs, isRunning, toggle } = useTimer()
  const { isDark, toggle: toggleTheme } = useTheme()

  const active = NAV_ITEMS.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to)))
  const showLive = timer.status !== 'idle'
  const liveValue = timer.targetMs ? formatClock(remainingMs) : formatClock(elapsedMs)

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line/[0.05] bg-ink-950/80 px-4 backdrop-blur-xl sm:gap-3 lg:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open navigation"
        className="-ml-1.5 grid size-10 place-items-center rounded-xl text-mist-400 transition hover:bg-line/[0.06] hover:text-mist-100 active:scale-95 lg:hidden"
      >
        <Menu className="size-[19px]" />
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-semibold text-mist-100">{active?.label ?? 'StudyFlow'}</p>
        <p className="hidden truncate text-[11.5px] text-mist-600 sm:block">{formatFullDate()}</p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {showLive && (
          <Link
            to="/timer"
            className="group flex items-center gap-2 rounded-xl border border-line/[0.08] bg-line/[0.04] py-1.5 pl-2 pr-1.5 transition hover:border-line/[0.15]"
            title="Open the focus timer"
          >
            <span
              className={cn(
                'size-1.5 rounded-full',
                isRunning ? 'animate-pulse-soft bg-mint-400' : 'bg-amberx-400',
              )}
            />
            <span className="font-mono text-[12.5px] font-medium tabular-nums text-mist-200">{liveValue}</span>
            <span className="hidden text-[11px] text-mist-500 md:inline">
              {timer.status === 'paused' ? 'Paused' : timer.mode === 'pomodoro' ? 'Focus' : 'Studying'}
            </span>
            <span
              role="button"
              tabIndex={0}
              onClick={(event) => {
                event.preventDefault()
                toggle()
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  toggle()
                }
              }}
              aria-label={isRunning ? 'Pause timer' : 'Resume timer'}
              className="grid size-7 place-items-center rounded-md text-mist-300 transition hover:bg-line/10 hover:text-mist-100"
            >
              {isRunning ? <Pause className="size-3 fill-current" /> : <Play className="size-3 fill-current" />}
            </span>
          </Link>
        )}

        <div className="hidden items-center gap-1.5 rounded-xl border border-line/[0.06] bg-line/[0.03] px-2.5 py-1.5 sm:flex">
          <Flame className={cn('size-3.5', stats.streak > 0 ? 'text-amberx-400' : 'text-mist-600')} />
          <span className="text-[12px] font-semibold text-mist-200">{stats.streak}</span>
          <span className="hidden text-[11px] text-mist-600 md:inline">day streak</span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
          title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
          className="grid size-10 place-items-center rounded-xl text-mist-400 transition hover:bg-line/[0.06] hover:text-mist-100 active:scale-95 sm:size-9"
        >
          {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
        </button>

        <Link
          to="/timer"
          className="hidden h-9 items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-brand-400 active:scale-[0.98] sm:inline-flex"
        >
          <TimerIcon className="size-3.5" />
          Focus
        </Link>
      </div>
    </header>
  )
}
