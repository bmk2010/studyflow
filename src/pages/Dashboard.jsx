import { Link } from 'react-router-dom'
import InstallAppCard from '../components/ui/InstallAppCard.jsx'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Flame,
  ListChecks,
  Play,
  Plus,
  Sparkles,
  Target,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useData } from '../context/DataContext.jsx'
import Card, { CardHeader } from '../components/ui/Card.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import ProgressBar from '../components/ui/ProgressBar.jsx'
import ProgressRing from '../components/ui/ProgressRing.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import SessionRow from '../components/sessions/SessionRow.jsx'
import TaskRow from '../components/tasks/TaskRow.jsx'
import ChartTooltip from '../components/charts/ChartTooltip.jsx'
import {
  dailySeries,
  minutesInRange,
  minutesOnDay,
  subjectBreakdown,
} from '../lib/stats.js'
import { addDays, formatDayLabel, formatDuration, formatWeekday, greeting, startOfWeek, toDayKey, formatFullDate } from '../lib/date.js'

export default function Dashboard() {
  const { sessions, tasks, subjects, subjectMap, stats, toggleTask, deleteSession } = useData()
  const week = dailySeries(sessions, 7)
  const weekStart = startOfWeek()
  const lastWeekStart = addDays(weekStart, -7)
  const lastWeekEnd = addDays(weekStart, -1)
  const thisWeekMinutes = minutesInRange(sessions, weekStart, new Date())
  const lastWeekMinutes = minutesInRange(sessions, lastWeekStart, lastWeekEnd)
  const todayMinutes = minutesOnDay(sessions, toDayKey())
  const recent = sessions.slice(0, 5)
  const upcoming = [...tasks]
    .filter((task) => !task.completed)
    .sort((a, b) => {
      const aKey = a.dueDate || '9999-12-31'
      const bKey = b.dueDate || '9999-12-31'
      if (aKey !== bKey) return aKey.localeCompare(bKey)
      const order = { high: 0, medium: 1, low: 2 }
      return (order[a.priority] ?? 1) - (order[b.priority] ?? 1)
    })
    .slice(0, 4)

  const topSubjects = subjectBreakdown(sessions, subjects).slice(0, 3)
  const delta = lastWeekMinutes > 0 ? Math.round(((thisWeekMinutes - lastWeekMinutes) / lastWeekMinutes) * 100) : null
  const remaining = Math.max(0, stats.dailyGoal - todayMinutes)

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-300/80">
            {formatFullDate()}
          </p>
          <h1 className="mt-1.5 text-[26px] font-semibold leading-tight tracking-[-0.03em] text-mist-100 sm:text-[32px]">
            {greeting()}. Ready to focus?
          </h1>
          <p className="mt-1.5 text-[13.5px] text-mist-500">
            {todayMinutes > 0
              ? `You've logged ${formatDuration(todayMinutes)} today${remaining > 0 ? ` — ${formatDuration(remaining)} to hit your goal.` : ' — daily goal complete.'}`
              : `Your daily goal is ${formatDuration(stats.dailyGoal)}. One focused session is all it takes to start.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/tasks"
            state={{ openForm: true }}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line/10 bg-line/[0.05] px-4 text-[13px] font-medium text-mist-200 transition hover:border-line/20 hover:bg-line/[0.08]"
          >
            <Plus className="size-4" />
            New task
          </Link>
          <Link
            to="/timer"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-500 px-4 text-[13px] font-semibold text-white shadow-[0_12px_32px_-16px_rgba(124,108,255,1)] transition hover:bg-brand-400"
          >
            <Play className="size-3.5 fill-current" />
            Start focus
          </Link>
        </div>
      </div>

      <InstallAppCard className="xl:hidden" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Clock}
          label="Total study time"
          value={formatDuration(stats.totalMinutes)}
          hint={`${stats.totalSessions} session${stats.totalSessions === 1 ? '' : 's'} recorded`}
          accent="#9A8DFF"
        />
        <StatCard
          icon={CalendarDays}
          label="Today"
          value={formatDuration(todayMinutes)}
          hint={
            lastWeekMinutes >= 0
              ? todayMinutes === 0
                ? 'No sessions yet today'
                : `${Math.round((todayMinutes / Math.max(1, stats.dailyGoal)) * 100)}% of your daily goal`
              : ''
          }
          accent="#45E0B0"
        />
        <Card className="p-4.5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-mist-500">Daily goal</span>
            <span className="grid size-8 place-items-center rounded-lg border border-line/[0.06] bg-brand-500/10 text-brand-300">
              <Target className="size-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-[26px] font-semibold leading-none tracking-tight text-mist-100">
              {stats.todayGoalPercent}%
            </span>
            <span className="text-[13px] text-mist-500">
              {Math.round(todayMinutes)}/{stats.dailyGoal}m
            </span>
          </div>
          <ProgressBar value={stats.todayGoalPercent} className="mt-3" height="h-1.5" />
        </Card>
        <StatCard
          icon={Flame}
          label="Current streak"
          value={stats.streak}
          suffix={stats.streak === 1 ? 'day' : 'days'}
          hint={`Longest streak: ${stats.longestStreak} day${stats.longestStreak === 1 ? '' : 's'}`}
          accent="#FFC061"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader
              title="This week"
              subtitle={`${formatDuration(thisWeekMinutes)} studied this week`}
              action={
                delta !== null ? (
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
                      delta >= 0 ? 'bg-mint-500/10 text-mint-400' : 'bg-coral-400/10 text-coral-400'
                    }`}
                  >
                    {delta >= 0 ? '+' : ''}
                    {delta}%
                  </span>
                ) : null
              }
            />
            <div className="-ml-1 h-[236px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={week} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="weeklyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#7C6CFF" stopOpacity={0.34} />
                      <stop offset="100%" stopColor="#7C6CFF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis
                    dataKey="dayKey"
                    tickFormatter={(value) => formatWeekday(value)}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--chart-tick-muted)', fontSize: 11 }}
                    tickFormatter={(value) => `${value}m`}
                    width={52}
                  />
                  <Tooltip
                    content={
                      <ChartTooltip labelFormatter={(value) => formatDayLabel(value, { weekday: 'long' })} />
                    }
                    cursor={{ stroke: 'var(--chart-cursor)' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="minutes"
                    name="Study time"
                    stroke="#8F82FF"
                    strokeWidth={2.4}
                    fill="url(#weeklyFill)"
                    activeDot={{ r: 4, fill: '#B3AAFF', stroke: 'var(--color-ink-900)', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {topSubjects.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line/[0.05] pt-3.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-mist-600">Top subjects</span>
                {topSubjects.map((subject) => (
                  <span key={subject.id} className="flex items-center gap-1.5 text-[12px] text-mist-400">
                    <span className="size-1.5 rounded-full" style={{ backgroundColor: subject.color }} />
                    {subject.name}
                    <span className="text-mist-600">{formatDuration(subject.minutes)}</span>
                  </span>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Recent sessions"
              subtitle="Your latest study blocks"
              action={
                <Link
                  to="/analytics"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-mist-400 transition hover:text-brand-300"
                >
                  Analytics
                  <ArrowRight className="size-3.5" />
                </Link>
              }
            />
            {recent.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                compact
                title="No sessions yet"
                description="Start the focus timer and your study blocks will appear here."
                action={
                  <Link
                    to="/timer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-brand-400"
                  >
                    <Play className="size-3 fill-current" />
                    Start a session
                  </Link>
                }
              />
            ) : (
              <div className="-mt-1 space-y-0.5">
                {recent.map((session) => (
                  <SessionRow
                    key={session.id}
                    session={session}
                    subject={subjectMap.get(session.subjectId)}
                    showDate
                    onDelete={deleteSession}
                  />
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <InstallAppCard className="hidden xl:block" />
          <Card glow="radial-gradient(circle, rgba(124,108,255,0.5), transparent 70%)">
            <CardHeader title="Today's goal" subtitle={`${stats.dailyGoal} minutes target`} />
            <div className="flex flex-col items-center py-2">
              <ProgressRing value={stats.todayGoalPercent} size={148} strokeWidth={10} gradientId="daily-goal">
                <div className="text-center">
                  <p className="text-[28px] font-semibold leading-none tracking-tight text-mist-100">
                    {stats.todayGoalPercent}%
                  </p>
                  <p className="mt-1 text-[11.5px] text-mist-500">
                    {Math.round(todayMinutes)} / {stats.dailyGoal} min
                  </p>
                </div>
              </ProgressRing>
              <p className="mt-4 text-center text-[12.5px] leading-relaxed text-mist-500">
                {remaining > 0
                  ? `${formatDuration(remaining)} left to complete today's goal.`
                  : 'Goal complete — anything more is a bonus.'}
              </p>
              <Link
                to="/timer"
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-line/10 bg-line/[0.04] px-3.5 text-[12.5px] font-medium text-mist-200 transition hover:border-line/20 hover:bg-line/[0.08]"
              >
                <Play className="size-3 fill-current" />
                {stats.todayMinutes > 0 ? 'Continue studying' : 'Begin now'}
              </Link>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Upcoming tasks"
              subtitle={`${stats.openTasks} open`}
              action={
                <Link
                  to="/tasks"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-mist-400 transition hover:text-brand-300"
                >
                  All
                  <ArrowRight className="size-3.5" />
                </Link>
              }
            />
            {upcoming.length === 0 ? (
              <EmptyState
                icon={ListChecks}
                compact
                title="Nothing due"
                description="Add a task to plan your next study block."
                action={
                  <Link
                    to="/tasks"
                    state={{ openForm: true }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line/10 bg-line/[0.04] px-3.5 text-[12.5px] font-medium text-mist-200 transition hover:border-line/20"
                  >
                    <Plus className="size-3.5" />
                    Add task
                  </Link>
                }
              />
            ) : (
              <div className="space-y-2">
                {upcoming.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    compact
                    subject={subjectMap.get(task.subjectId)}
                    onToggle={toggleTask}
                  />
                ))}
              </div>
            )}
          </Card>

          <Card className="border-brand-500/15 bg-gradient-to-br from-brand-500/[0.12] to-transparent p-4.5">
            <div className="flex items-start gap-3">
              <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-500/15 text-brand-300">
                <CheckCircle2 className="size-4" />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-mist-100">
                  {stats.completedTasks} task{stats.completedTasks === 1 ? '' : 's'} completed
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-mist-500">
                  {stats.totalSessions > 0
                    ? `Average session length: ${formatDuration(Math.round(stats.avgSessionMinutes))}.`
                    : 'Complete tasks and sessions to build your study profile.'}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
