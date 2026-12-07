import { Flame, Hourglass, Timer, Trash2 } from 'lucide-react'
import { formatDuration, formatTimeOfDay } from '../../lib/date.js'

const MODE_META = {
  pomodoro: { icon: Flame, label: 'Pomodoro', color: '#FF7A8A' },
  countdown: { icon: Hourglass, label: 'Countdown', color: '#FFC061' },
  stopwatch: { icon: Timer, label: 'Stopwatch', color: '#7C6CFF' },
}

export default function SessionRow({ session, subject, onDelete, showDate }) {
  const meta = MODE_META[session.mode] ?? MODE_META.stopwatch
  const Icon = meta.icon
  const seconds = Math.max(0, Number(session.durationSeconds) || 0)
  const durationLabel = seconds < 60 ? `${Math.round(seconds)}s` : formatDuration(seconds / 60)

  return (
    <div className="group flex items-center gap-3 rounded-xl border border-transparent px-2 py-2.5 transition hover:border-line/[0.06] hover:bg-line/[0.025]">
      <div
        className="grid size-9 shrink-0 place-items-center rounded-lg border border-line/[0.06]"
        style={{ background: `${subject?.color ?? meta.color}14`, color: subject?.color ?? meta.color }}
      >
        <Icon className="size-4" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-[13px] font-medium text-mist-100">{subject?.name ?? 'Uncategorized'}</p>
          <span className="shrink-0 text-[10.5px] font-medium uppercase tracking-wide text-mist-600">{meta.label}</span>
        </div>
        <p className="mt-0.5 truncate text-[11.5px] text-mist-500">
          {showDate ? new Date(session.startedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
          {showDate ? ' · ' : ''}
          {formatTimeOfDay(session.startedAt)}
          {session.notes ? ` · ${session.notes}` : ''}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span className="font-mono text-[12.5px] font-medium tabular-nums text-mist-200">
          {durationLabel}
        </span>
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(session)}
            aria-label="Delete session"
            className="grid size-7 place-items-center rounded-lg text-mist-600 opacity-0 transition hover:bg-coral-400/10 hover:text-coral-400 group-hover:opacity-100 max-sm:opacity-100"
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}
