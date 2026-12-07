import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, BarChart3, CalendarRange, Clock, Flame, PieChart as PieIcon, Play, Target } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useData } from '../context/DataContext.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card, { CardHeader } from '../components/ui/Card.jsx'
import StatCard from '../components/ui/StatCard.jsx'
import SegmentedControl from '../components/ui/SegmentedControl.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import ChartTooltip from '../components/charts/ChartTooltip.jsx'
import {
  dailySeries,
  heatmapData,
  minutesOnDay,
  monthlySeries,
  movingAverage,
  subjectBreakdown,
  weeklySeries,
} from '../lib/stats.js'
import { formatDayLabel, formatDuration, formatWeekday, parseDayKey, toDayKey } from '../lib/date.js'

const VIEWS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

const RANGES = [
  { value: 14, label: '14 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
]

function Heatmap({ sessions, goal }) {
  const { columns, monthLabels } = useMemo(() => heatmapData(sessions, 18), [sessions])
  const cell = 13
  const gap = 3
  const step = cell + gap

  const levelFor = (minutes) => {
    if (!minutes) return 0
    const ratio = goal ? minutes / goal : minutes / 120
    if (ratio <= 0.25) return 1
    if (ratio <= 0.5) return 2
    if (ratio <= 1) return 3
    return 4
  }

  const LEVEL_STYLES = [
    'bg-line/[0.045]',
    'bg-brand-500/20',
    'bg-brand-500/40',
    'bg-brand-500/65',
    'bg-brand-400',
  ]

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[680px]">
          <div className="relative mb-1.5 h-3.5" style={{ width: columns.length * step }}>
            {monthLabels.map((month) => (
              <span
                key={`${month.label}-${month.index}`}
                className="absolute text-[10px] font-medium text-mist-600"
                style={{ left: month.index * step }}
              >
                {month.label}
              </span>
            ))}
          </div>
          <div className="flex gap-1">
            <div className="mr-1 flex flex-col gap-[3px]">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => (
                <span
                  key={day}
                  className="text-[9.5px] leading-none text-mist-600"
                  style={{ height: cell, lineHeight: `${cell}px` }}
                >
                  {index % 2 === 0 ? day : ''}
                </span>
              ))}
            </div>
            <div className="flex gap-[3px]">
              {columns.map((column, columnIndex) => (
                <div key={columnIndex} className="flex flex-col gap-[3px]">
                  {column.map((day) => (
                    <div
                      key={day.dayKey}
                      title={`${formatDayLabel(day.dayKey, { weekday: 'short' })} — ${day.minutes ? formatDuration(day.minutes) : 'no study'}`}
                      className={`rounded-[3px] ${day.future ? 'bg-transparent' : LEVEL_STYLES[levelFor(day.minutes)]}`}
                      style={{ width: cell, height: cell }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <p className="text-[11.5px] text-mist-600">
          {sessions.length > 0
            ? `${sessions.filter((session) => session.date).length} sessions over 18 weeks`
            : 'Your study history will fill in as you log sessions.'}
        </p>
        <div className="flex items-center gap-1.5 text-[10.5px] text-mist-600">
          Less
          {LEVEL_STYLES.map((style, index) => (
            <span key={index} className={`size-[11px] rounded-[3px] ${style}`} />
          ))}
          More
        </div>
      </div>
    </div>
  )
}

export default function Analytics() {
  const { sessions, subjects, settings } = useData()
  const [view, setView] = useState('daily')
  const [range, setRange] = useState(30)

  const analysis = useMemo(() => {
    if (view === 'daily') {
      const series = dailySeries(sessions, range)
      const startKey = series[0]?.dayKey
      const rangeSessions = sessions.filter((session) => session.date >= startKey)
      const total = series.reduce((acc, point) => acc + point.minutes, 0)
      const best = series.reduce((acc, point) => (point.minutes > acc.minutes ? point : acc), series[0] || { minutes: 0 })
      return {
        chart: movingAverage(series, 7).map((point) => ({
          label: point.dayKey,
          minutes: point.minutes,
          average: point.average,
          tick: formatDayLabel(point.dayKey),
        })),
        rangeSessions,
        total,
        average: Math.round(total / Math.max(1, series.length)),
        best,
        startKey,
      }
    }

    if (view === 'weekly') {
      const series = weeklySeries(sessions, 12)
      const startKey = toDayKey(series[0]?.start ?? new Date())
      const rangeSessions = sessions.filter((session) => session.date >= startKey)
      const total = series.reduce((acc, point) => acc + point.minutes, 0)
      const best = series.reduce((acc, point) => (point.minutes > acc.minutes ? point : acc), series[0] || { minutes: 0 })
      return {
        chart: series.map((point) => ({ label: point.label, minutes: point.minutes, tick: point.label })),
        rangeSessions,
        total,
        average: Math.round(total / Math.max(1, series.length)),
        best,
        startKey,
      }
    }

    const series = monthlySeries(sessions, 6)
    const startKey = toDayKey(series[0]?.start ?? new Date())
    const rangeSessions = sessions.filter((session) => session.date >= startKey)
    const total = series.reduce((acc, point) => acc + point.minutes, 0)
    const best = series.reduce((acc, point) => (point.minutes > acc.minutes ? point : acc), series[0] || { minutes: 0 })
    return {
      chart: series.map((point) => ({ label: point.label, minutes: point.minutes, tick: point.label })),
      rangeSessions,
      total,
      average: Math.round(total / Math.max(1, series.length)),
      best,
      startKey,
    }
  }, [sessions, view, range])

  const breakdown = useMemo(() => subjectBreakdown(analysis.rangeSessions, subjects), [analysis.rangeSessions, subjects])
  const distributionTotal = breakdown.reduce((acc, entry) => acc + entry.minutes, 0)

  const weekdayStats = useMemo(() => {
    const buckets = Array.from({ length: 7 }, () => ({ total: 0, days: new Set() }))
    for (const session of analysis.rangeSessions) {
      const date = parseDayKey(session.date)
      if (!date) continue
      const index = (date.getDay() + 6) % 7
      buckets[index].total += session.durationSeconds / 60
      buckets[index].days.add(session.date)
    }
    return buckets.map((bucket, index) => ({
      label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index],
      minutes: Math.round(bucket.total / Math.max(1, bucket.days.size)),
    }))
  }, [analysis.rangeSessions])

  const activeDays = useMemo(
    () => new Set(analysis.rangeSessions.filter((session) => session.durationSeconds > 0).map((session) => session.date)).size,
    [analysis.rangeSessions],
  )

  const todayKey = toDayKey()
  const periodDays = view === 'daily' ? range : view === 'weekly' ? 12 * 7 : 183
  const bestKey = analysis.best?.dayKey || analysis.best?.label
  const bestLabel = bestKey
    ? view === 'daily'
      ? formatDayLabel(bestKey, { weekday: 'short', month: 'short', day: 'numeric' })
      : bestKey
    : '—'

  if (sessions.length === 0) {
    return (
      <div>
        <PageHeader title="Analytics" description="Understand your study patterns and where your time goes." />
        <EmptyState
          icon={BarChart3}
          title="No data to analyze yet"
          description="Complete your first focus session and your trends, subject distribution and heatmap will appear here."
          action={
            <Link
              to="/timer"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-500 px-4 text-[13px] font-semibold text-white transition hover:bg-brand-400"
            >
              <Play className="size-3.5 fill-current" />
              Start focusing
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analytics"
        description="Understand your study patterns and where your time goes."
        actions={
          view === 'daily' ? (
            <SegmentedControl value={range} onChange={setRange} options={RANGES.map((item) => ({ ...item, label: item.label }))} />
          ) : (
            <SegmentedControl value={view} onChange={setView} options={VIEWS} />
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Clock}
          label={`${view} total`}
          value={formatDuration(analysis.total)}
          hint={`${analysis.rangeSessions.length} sessions in this period`}
          accent="#9A8DFF"
        />
        <StatCard
          icon={Activity}
          label={view === 'daily' ? 'Daily average' : `${view} average`}
          value={formatDuration(analysis.average)}
          hint={`${activeDays} active day${activeDays === 1 ? '' : 's'}`}
          accent="#45E0B0"
        />
        <StatCard
          icon={Flame}
          label="Best period"
          value={formatDuration(analysis.best?.minutes || 0)}
          hint={bestLabel || 'Keep going'}
          accent="#FFC061"
        />
        <StatCard
          icon={Target}
          label="Active days"
          value={activeDays}
          suffix={`of ${periodDays}`}
          hint={`${Math.round((activeDays / periodDays) * 100)}% of days with study time`}
          accent="#FF7A8A"
        />
      </div>

      <Card>
        <CardHeader
          title="Study trend"
          subtitle={
            view === 'daily'
              ? 'Daily minutes with a 7-day rolling average'
              : view === 'weekly'
                ? 'Minutes studied per week (last 12 weeks)'
                : 'Minutes studied per month (last 6 months)'
          }
          action={<SegmentedControl value={view} onChange={setView} options={VIEWS} size="sm" />}
        />
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {view === 'daily' ? (
              <AreaChart data={analysis.chart} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7C6CFF" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#7C6CFF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="tick"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                  interval={Math.max(0, Math.floor(analysis.chart.length / 8) - 1)}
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
                  content={<ChartTooltip labelFormatter={(value) => value} />}
                  cursor={{ stroke: 'var(--chart-cursor)' }}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  name="Daily minutes"
                  stroke="#8F82FF"
                  strokeWidth={2.2}
                  fill="url(#trendFill)"
                  dot={false}
                  activeDot={{ r: 4, fill: '#B3AAFF', stroke: 'var(--color-ink-900)', strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="average"
                  name="7-day average"
                  stroke="#45E0B0"
                  strokeWidth={1.6}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </AreaChart>
            ) : (
              <BarChart data={analysis.chart} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="var(--chart-grid)" />
                <XAxis dataKey="tick" axisLine={false} tickLine={false} tick={{ fill: 'var(--chart-tick)', fontSize: 11 }} dy={8} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--chart-tick-muted)', fontSize: 11 }}
                  tickFormatter={(value) => `${value}m`}
                  width={52}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--chart-cursor-fill)' }} />
                <Bar dataKey="minutes" name="Study time" fill="#7C6CFF" radius={[6, 6, 2, 2]} maxBarSize={42} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Subject distribution" subtitle="Where your focus time went" icon={PieIcon} />
          {breakdown.length === 0 ? (
            <EmptyState icon={PieIcon} compact title="No subject data" description="Assign a subject when you study to see this breakdown." />
          ) : (
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative h-[188px] w-[188px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown}
                      dataKey="minutes"
                      nameKey="name"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={2.5}
                      stroke="none"
                    >
                      {breakdown.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center">
                  <div className="text-center">
                    <p className="text-[17px] font-semibold text-mist-100">{formatDuration(distributionTotal)}</p>
                    <p className="text-[10.5px] text-mist-600">total</p>
                  </div>
                </div>
              </div>
              <div className="w-full flex-1 space-y-2">
                {breakdown.slice(0, 6).map((entry) => (
                  <div key={entry.id} className="flex items-center gap-2.5">
                    <span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="min-w-0 flex-1 truncate text-[12.5px] text-mist-300">{entry.name}</span>
                    <span className="font-mono text-[11.5px] text-mist-500">
                      {Math.round((entry.minutes / Math.max(1, distributionTotal)) * 100)}%
                    </span>
                    <span className="w-14 text-right font-mono text-[11.5px] text-mist-400">
                      {formatDuration(entry.minutes)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Weekly rhythm" subtitle="Average minutes per weekday" icon={CalendarRange} />
          <div className="h-[188px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayStats} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="var(--chart-grid)" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--chart-tick)', fontSize: 11 }} dy={6} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--chart-tick-muted)', fontSize: 11 }}
                  tickFormatter={(value) => `${value}m`}
                  width={48}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--chart-cursor-fill)' }} />
                <Bar dataKey="minutes" name="Average" radius={[5, 5, 2, 2]} maxBarSize={28}>
                  {weekdayStats.map((entry, index) => (
                    <Cell key={entry.label} fill={index === 5 || index === 6 ? '#45E0B0' : '#7C6CFF'} fillOpacity={index === 5 || index === 6 ? 0.75 : 0.9} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Study heatmap"
          subtitle="Every square is a day — brighter means more focused time"
          action={
            <span className="rounded-full bg-line/[0.04] px-2.5 py-1 text-[11px] font-medium text-mist-500">
              Target {settings.dailyGoalMinutes}m/day
            </span>
          }
        />
        <Heatmap sessions={sessions} goal={settings.dailyGoalMinutes} />
      </Card>

      <Card>
        <CardHeader title="Today at a glance" subtitle={formatDayLabel(todayKey, { weekday: 'long', month: 'long', day: 'numeric' })} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Today', value: formatDuration(Math.round(minutesOnDay(sessions, todayKey))) },
            { label: 'Sessions', value: sessions.filter((session) => session.date === todayKey).length },
            { label: 'Goal', value: `${settings.dailyGoalMinutes}m` },
            { label: 'Remaining', value: formatDuration(Math.max(0, settings.dailyGoalMinutes - Math.round(minutesOnDay(sessions, todayKey)))) },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-line/[0.06] bg-line/[0.02] p-3">
              <p className="text-[10.5px] font-medium uppercase tracking-wider text-mist-600">{item.label}</p>
              <p className="mt-1.5 font-mono text-[15px] font-medium text-mist-100">{item.value}</p>
            </div>
          ))}
        </div>
      </Card>

      <p className="px-1 text-[11px] text-mist-600">
        Showing {formatWeekday(analysis.startKey || todayKey, 'long')} onwards · {view} view. Week starts on Monday.
      </p>
    </div>
  )
}
