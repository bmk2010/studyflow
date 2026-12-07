import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Coffee,
  Flame,
  Hourglass,
  Info,
  Pause,
  Play,
  RotateCcw,
  Save,
  SkipForward,
  Timer as TimerIcon,
  Zap,
} from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { useTimer } from '../context/TimerContext.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card, { CardHeader } from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import ProgressRing from '../components/ui/ProgressRing.jsx'
import SegmentedControl from '../components/ui/SegmentedControl.jsx'
import { Field, Input, Select, Textarea } from '../components/ui/Field.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import SessionRow from '../components/sessions/SessionRow.jsx'
import { TIMER_MODES } from '../lib/constants.js'
import { formatClock, formatDuration, toDayKey } from '../lib/date.js'
import { cn } from '../lib/utils.js'
import { sessionMinutes } from '../lib/stats.js'

const MODE_ICONS = { stopwatch: TimerIcon, pomodoro: Flame, countdown: Hourglass }

export default function FocusTimer() {
  const { sessions, subjects, subjectMap, settings, deleteSession } = useData()
  const {
    timer,
    elapsedMs,
    remainingMs,
    progress,
    isRunning,
    isPaused,
    start,
    pause,
    reset,
    skipPhase,
    setMode,
    setSubject,
    setNotes,
    setCountdownMinutes,
    phaseLabel,
    ready,
  } = useTimer()
  const [resetting, setResetting] = useState(false)

  const todaySessions = useMemo(
    () => sessions.filter((session) => session.date === toDayKey()),
    [sessions],
  )
  const todayTotal = todaySessions.reduce((acc, session) => acc + sessionMinutes(session), 0)

  const activeSubject = subjectMap.get(timer.subjectId)
  const ringValue =
    timer.mode === 'stopwatch'
      ? Math.min(100, (elapsedMs / 3600000) * 100)
      : Math.max(0, Math.min(100, progress * 100))

  const targetMinutes = timer.targetMs ? Math.round(timer.targetMs / 60000) : timer.countdownMinutes
  const displayMs = timer.mode === 'stopwatch' ? elapsedMs : timer.targetMs ? remainingMs : targetMinutes * 60000

  const rounds = Math.max(2, Number(settings.longBreakInterval) || 4)
  const phaseIcon = timer.phase === 'focus' ? Zap : Coffee
  const PhaseIcon = phaseIcon

  const statusLabel = isRunning ? 'In progress' : isPaused ? 'Paused' : 'Ready'
  const statusTone = isRunning
    ? 'bg-mint-400/10 text-mint-400 border-mint-400/25'
    : isPaused
      ? 'bg-amberx-400/10 text-amberx-400 border-amberx-400/25'
      : 'bg-line/[0.04] text-mist-500 border-line/[0.08]'

  const handleReset = async () => {
    setResetting(true)
    try {
      await reset()
    } finally {
      setResetting(false)
    }
  }

  if (!ready) {
    return (
      <div className="grid min-h-[40vh] place-items-center">
        <div className="flex items-center gap-2 text-[13px] text-mist-500">
          <span className="size-3.5 animate-spin rounded-full border-2 border-line/15 border-t-brand-400" />
          Restoring your timer…
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Focus Timer"
        description="Timestamp-based tracking that stays accurate even when the tab sleeps."
        actions={
          <span className={cn('inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium', statusTone)}>
            <span className={cn('size-1.5 rounded-full', isRunning ? 'animate-pulse-soft bg-mint-400' : isPaused ? 'bg-amberx-400' : 'bg-mist-600')} />
            {statusLabel}
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Card className="relative overflow-hidden p-5 sm:p-7">
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 h-72 w-[520px] -translate-x-1/2 rounded-full opacity-[0.16] blur-3xl"
            style={{
              background:
                timer.mode === 'pomodoro'
                  ? 'radial-gradient(circle, #FF7A8A, transparent 65%)'
                  : timer.mode === 'countdown'
                    ? 'radial-gradient(circle, #FFC061, transparent 65%)'
                    : 'radial-gradient(circle, #7C6CFF, transparent 65%)',
            }}
          />

          <div className="relative flex flex-col items-center">
            <SegmentedControl
              value={timer.mode}
              onChange={setMode}
              options={TIMER_MODES.map((mode) => ({
                value: mode.value,
                label: mode.label,
                icon: MODE_ICONS[mode.value],
              }))}
            />

            {timer.mode === 'pomodoro' && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium',
                    timer.phase === 'focus'
                      ? 'border-coral-400/25 bg-coral-400/10 text-coral-400'
                      : 'border-mint-500/25 bg-mint-500/10 text-mint-400',
                  )}
                >
                  <PhaseIcon className="size-3" />
                  {phaseLabel}
                </span>
                <span className="text-[11.5px] text-mist-500">
                  Round {timer.round} of {rounds}
                </span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: rounds }).map((_, index) => (
                    <span
                      key={index}
                      className={cn(
                        'size-1.5 rounded-full transition-colors',
                        index < timer.round - 1 || (timer.round === rounds && timer.phase !== 'focus')
                          ? 'bg-coral-400'
                          : index === timer.round - 1
                            ? 'bg-coral-400/60'
                            : 'bg-line/12',
                      )}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 scale-[0.84] sm:scale-100">
              <ProgressRing
                value={ringValue}
                size={300}
                strokeWidth={9}
                gradientId="timertrack"
                colors={
                  timer.mode === 'pomodoro'
                    ? timer.phase === 'focus'
                      ? ['#FF9AA6', '#FF7A8A']
                      : ['#45E0B0', '#62B6FF']
                    : timer.mode === 'countdown'
                      ? ['#FFD48F', '#FFC061']
                      : ['#B3AAFF', '#7C6CFF']
                }
              >
                <div className="text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-600">
                    {timer.mode === 'stopwatch'
                      ? 'Elapsed'
                      : timer.mode === 'pomodoro'
                        ? `${phaseLabel} · ${targetMinutes}m`
                        : `${targetMinutes} minute countdown`}
                  </p>
                  <p className="mt-2 font-mono text-[52px] font-medium leading-none tracking-[-0.03em] text-mist-100 tabular-nums">
                    {formatClock(displayMs)}
                  </p>
                  <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11.5px] text-mist-500">
                    <span className="size-1.5 rounded-full" style={{ backgroundColor: activeSubject?.color ?? '#565D71' }} />
                    {activeSubject?.name ?? 'No subject selected'}
                  </p>
                </div>
              </ProgressRing>
            </div>

            <div className="mt-6 flex w-full max-w-md flex-col gap-2 sm:flex-row sm:justify-center">
              <Button
                size="lg"
                onClick={isRunning ? pause : start}
                className="sm:min-w-[164px]"
                variant={isRunning ? 'secondary' : 'primary'}
              >
                {isRunning ? (
                  <>
                    <Pause className="size-4 fill-current" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="size-4 fill-current" /> {isPaused ? 'Resume' : 'Start'}
                  </>
                )}
              </Button>

              {timer.mode === 'pomodoro' && (
                <Button size="lg" variant="secondary" onClick={skipPhase} className="sm:min-w-[130px]">
                  <SkipForward className="size-4" />
                  Skip
                </Button>
              )}

              <Button size="lg" variant="ghost" onClick={handleReset} disabled={resetting}>
                <RotateCcw className="size-4" />
                {resetting ? 'Resetting…' : 'Reset'}
              </Button>
            </div>

            <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-[11.5px] leading-relaxed text-mist-600">
              <Info className="size-3.5 shrink-0" />
              {elapsedMs >= 10000
                ? 'Reset saves this session (10s+) before clearing the timer.'
                : 'Sessions of 10 seconds or more are saved automatically.'}
            </p>

            <div className="mt-6 grid w-full grid-cols-3 divide-x divide-line/[0.06] rounded-xl border border-line/[0.06] bg-line/[0.02] py-3">
              <div className="px-3 text-center">
                <p className="text-[10px] font-medium uppercase tracking-wider text-mist-600">Today</p>
                <p className="mt-1 font-mono text-[13.5px] font-medium text-mist-100">{formatDuration(todayTotal)}</p>
              </div>
              <div className="px-3 text-center">
                <p className="text-[10px] font-medium uppercase tracking-wider text-mist-600">Sessions</p>
                <p className="mt-1 font-mono text-[13.5px] font-medium text-mist-100">{todaySessions.length}</p>
              </div>
              <div className="px-3 text-center">
                <p className="text-[10px] font-medium uppercase tracking-wider text-mist-600">Target</p>
                <p className="mt-1 font-mono text-[13.5px] font-medium text-mist-100">{settings.dailyGoalMinutes}m</p>
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Session details" subtitle="Attached to the session when it's saved" icon={Save} />
            <div className="space-y-4">
              <Field label="Subject">
                <Select value={timer.subjectId} onChange={(event) => setSubject(event.target.value)}>
                  <option value="">No subject</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Session notes" hint="optional">
                <Textarea
                  rows={3}
                  maxLength={400}
                  value={timer.notes}
                  placeholder="What are you working on?"
                  onChange={(event) => setNotes(event.target.value)}
                />
              </Field>

              {timer.mode === 'countdown' && (
                <Field label="Countdown length" hint={`${timer.countdownMinutes} min`}>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {(settings.countdownPresets || [15, 30, 45, 60]).map((minutes) => (
                      <button
                        key={minutes}
                        type="button"
                        disabled={isRunning}
                        onClick={() => setCountdownMinutes(minutes)}
                        className={cn(
                          'h-8 rounded-lg border px-3 text-[12px] font-medium transition disabled:opacity-40',
                          Number(timer.countdownMinutes) === minutes
                            ? 'border-brand-500/40 bg-brand-500/15 text-brand-300'
                            : 'border-line/[0.08] bg-line/[0.02] text-mist-400 hover:border-line/20 hover:text-mist-200',
                        )}
                      >
                        {minutes}m
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={1}
                      max={600}
                      value={timer.countdownMinutes}
                      disabled={isRunning}
                      onChange={(event) => setCountdownMinutes(event.target.value)}
                      className="w-24"
                      aria-label="Custom countdown minutes"
                    />
                    <span className="text-[12px] text-mist-500">minutes {isRunning ? '(pause to change)' : ''}</span>
                  </div>
                </Field>
              )}

              {timer.mode === 'pomodoro' && (
                <div className="rounded-xl border border-line/[0.06] bg-line/[0.02] p-3">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-mist-600">Cycle settings</p>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-[15px] font-semibold text-mist-100">{settings.pomodoroFocus}m</p>
                      <p className="text-[10.5px] text-mist-600">Focus</p>
                    </div>
                    <div>
                      <p className="text-[15px] font-semibold text-mist-100">{settings.pomodoroBreak}m</p>
                      <p className="text-[10.5px] text-mist-600">Break</p>
                    </div>
                    <div>
                      <p className="text-[15px] font-semibold text-mist-100">{settings.pomodoroLongBreak}m</p>
                      <p className="text-[10.5px] text-mist-600">Long</p>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-mist-600">
                    {settings.autoStartNext ? 'Breaks and focus rounds start automatically.' : 'Each round waits for you to press start.'} Adjust in Settings.
                  </p>
                </div>
              )}

              <div className="flex items-start gap-2 rounded-xl border border-brand-500/15 bg-brand-500/[0.06] p-3">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-brand-300" />
                <p className="text-[11.5px] leading-relaxed text-mist-400">
                  Your timer keeps running in the background and is restored if you reload the page.
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Today's sessions" subtitle={`${formatDuration(todayTotal)} studied`} />
            {todaySessions.length === 0 ? (
              <EmptyState
                icon={TimerIcon}
                compact
                title="No sessions today"
                description="Start the timer and your first block will appear here."
              />
            ) : (
              <div className="-mt-1 max-h-[320px] space-y-0.5 overflow-y-auto pr-1">
                {todaySessions.map((session) => (
                  <SessionRow
                    key={session.id}
                    session={session}
                    subject={subjectMap.get(session.subjectId)}
                    onDelete={deleteSession}
                  />
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
