import { addDays, daysBetween, parseDayKey, startOfDay, startOfMonth, startOfWeek, toDayKey } from './date.js'

export const SUBJECT_COLORS = [
  '#7C6CFF',
  '#45E0B0',
  '#FFC061',
  '#FF7A8A',
  '#62B6FF',
  '#C792FF',
  '#F97393',
  '#4DD4D0',
  '#F5A65B',
  '#8FD14F',
]

export function sessionMinutes(session) {
  return Math.max(0, (Number(session?.durationSeconds) || 0) / 60)
}

export function totalMinutes(sessions) {
  return sessions.reduce((acc, session) => acc + sessionMinutes(session), 0)
}

export function minutesOnDay(sessions, dayKey) {
  return sessions.reduce((acc, session) => acc + (session.date === dayKey ? sessionMinutes(session) : 0), 0)
}

export function sessionsOnDay(sessions, dayKey) {
  return sessions.filter((session) => session.date === dayKey)
}

export function minutesInRange(sessions, startDate, endDate) {
  const start = startOfDay(startDate).getTime()
  const end = startOfDay(endDate).getTime()
  return sessions.reduce((acc, session) => {
    const day = parseDayKey(session.date)
    if (!day) return acc
    const time = day.getTime()
    return time >= start && time <= end ? acc + sessionMinutes(session) : acc
  }, 0)
}

export function dailySeries(sessions, days = 7, endDate = new Date()) {
  const end = startOfDay(endDate)
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(end, index - (days - 1))
    const dayKey = toDayKey(date)
    return {
      dayKey,
      date,
      minutes: Math.round(minutesOnDay(sessions, dayKey)),
      sessions: sessionsOnDay(sessions, dayKey).length,
    }
  })
}

export function weeklySeries(sessions, weeks = 8, endDate = new Date()) {
  const currentWeekStart = startOfWeek(endDate)
  return Array.from({ length: weeks }, (_, index) => {
    const start = addDays(currentWeekStart, (index - (weeks - 1)) * 7)
    const end = addDays(start, 6)
    return {
      key: toDayKey(start),
      start,
      end,
      minutes: Math.round(minutesInRange(sessions, start, end)),
      label: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    }
  })
}

export function monthlySeries(sessions, months = 6, endDate = new Date()) {
  const anchor = startOfMonth(endDate)
  return Array.from({ length: months }, (_, index) => {
    const start = new Date(anchor.getFullYear(), anchor.getMonth() - (months - 1 - index), 1)
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0)
    return {
      key: `${start.getFullYear()}-${start.getMonth()}`,
      start,
      end,
      minutes: Math.round(minutesInRange(sessions, start, end)),
      label: start.toLocaleDateString('en-US', { month: 'short' }),
    }
  })
}

/** Consecutive days with study time, ending today (or yesterday if today is still empty). */
export function currentStreak(sessions) {
  const activeDays = new Set(sessions.filter((session) => sessionMinutes(session) > 0).map((session) => session.date))
  if (activeDays.size === 0) return 0

  const today = startOfDay(new Date())
  let cursor = today
  if (!activeDays.has(toDayKey(cursor))) {
    cursor = addDays(cursor, -1)
    if (!activeDays.has(toDayKey(cursor))) return 0
  }

  let streak = 0
  while (activeDays.has(toDayKey(cursor))) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

export function longestStreak(sessions) {
  const days = [...new Set(sessions.map((session) => session.date))].filter(Boolean).sort()
  let best = 0
  let run = 0
  let previous = null
  for (const day of days) {
    if (previous && daysBetween(previous, day) === 1) {
      run += 1
    } else {
      run = 1
    }
    best = Math.max(best, run)
    previous = day
  }
  return best
}

export function subjectBreakdown(sessions, subjects) {
  const map = new Map()
  for (const session of sessions) {
    const key = session.subjectId || 'unassigned'
    map.set(key, (map.get(key) || 0) + sessionMinutes(session))
  }

  return [...map.entries()]
    .map(([key, minutes]) => {
      const subject = subjects.find((item) => item.id === key)
      return {
        id: key,
        name: subject?.name ?? (key === 'unassigned' ? 'Uncategorized' : 'Deleted subject'),
        color: subject?.color ?? '#3D4252',
        minutes: Math.round(minutes),
      }
    })
    .filter((entry) => entry.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes)
}

export function heatmapData(sessions, weeks = 18, endDate = new Date()) {
  const end = startOfDay(endDate)
  const endWeekStart = startOfWeek(end)
  const start = addDays(endWeekStart, -(weeks - 1) * 7)
  const byDay = new Map()
  for (const session of sessions) {
    byDay.set(session.date, (byDay.get(session.date) || 0) + sessionMinutes(session))
  }

  const days = []
  for (let index = 0; index < weeks * 7; index += 1) {
    const date = addDays(start, index)
    const dayKey = toDayKey(date)
    days.push({
      dayKey,
      date,
      minutes: Math.round(byDay.get(dayKey) || 0),
      future: date.getTime() > end.getTime(),
    })
  }

  const columns = []
  for (let index = 0; index < weeks; index += 1) {
    columns.push(days.slice(index * 7, index * 7 + 7))
  }

  return { columns, start, end, monthLabels: buildMonthLabels(columns) }
}

function buildMonthLabels(columns) {
  const labels = []
  let lastMonth = -1
  columns.forEach((column, index) => {
    const first = column[0]?.date
    if (!first) return
    if (first.getMonth() !== lastMonth) {
      labels.push({
        index,
        label: first.toLocaleDateString('en-US', { month: 'short' }),
      })
      lastMonth = first.getMonth()
    }
  })
  return labels
}

export function activeDayCount(sessions) {
  return new Set(sessions.filter((session) => sessionMinutes(session) > 0).map((session) => session.date)).size
}

export function buildStats({ sessions, tasks, subjects, settings }) {
  const total = totalMinutes(sessions)
  const todayKey = toDayKey()
  const today = minutesOnDay(sessions, todayKey)
  const week = minutesInRange(sessions, startOfWeek(), startOfDay())
  const month = minutesInRange(sessions, startOfMonth(), startOfDay())
  const completedTasks = tasks.filter((task) => task.completed).length
  const activeDays = activeDayCount(sessions)
  const goal = Number(settings?.dailyGoalMinutes) || 0

  return {
    totalMinutes: Math.round(total),
    totalSessions: sessions.length,
    todayMinutes: Math.round(today),
    weekMinutes: Math.round(week),
    monthMinutes: Math.round(month),
    streak: currentStreak(sessions),
    longestStreak: longestStreak(sessions),
    completedTasks,
    openTasks: tasks.length - completedTasks,
    subjectsCount: subjects.length,
    activeDays,
    avgSessionMinutes: sessions.length ? total / sessions.length : 0,
    avgPerActiveDay: activeDays ? total / activeDays : 0,
    longestSessionMinutes: sessions.reduce((acc, session) => Math.max(acc, sessionMinutes(session)), 0),
    dailyGoal: goal,
    todayGoalPercent: goal ? Math.min(100, Math.round((today / goal) * 100)) : 0,
    daysMeetingGoal: sessions.length ? countDaysMeetingGoal(sessions, goal) : 0,
    pomodoroSessions: sessions.filter((session) => session.mode === 'pomodoro').length,
    weeklyGoal: Number(settings?.weeklyGoalMinutes) || 0,
    monthlyGoal: Number(settings?.monthlyGoalMinutes) || 0,
  }
}

export function countDaysMeetingGoal(sessions, goalMinutes) {
  if (!goalMinutes) return 0
  const byDay = new Map()
  for (const session of sessions) {
    byDay.set(session.date, (byDay.get(session.date) || 0) + sessionMinutes(session))
  }
  return [...byDay.values()].filter((minutes) => minutes >= goalMinutes).length
}

export function bestDay(sessions) {
  const byDay = new Map()
  for (const session of sessions) {
    byDay.set(session.date, (byDay.get(session.date) || 0) + sessionMinutes(session))
  }
  let best = null
  for (const [dayKey, minutes] of byDay.entries()) {
    if (!best || minutes > best.minutes) best = { dayKey, minutes: Math.round(minutes) }
  }
  return best
}

/** Rolling 7-day average of daily minutes for trend charts. */
export function movingAverage(series, window = 7) {
  return series.map((point, index) => {
    const from = Math.max(0, index - window + 1)
    const slice = series.slice(from, index + 1)
    const avg = slice.reduce((acc, item) => acc + item.minutes, 0) / slice.length
    return { ...point, average: Math.round(avg) }
  })
}

export function goalProgress({ sessions, goal }) {
  if (!goal) return { minutes: 0, target: 0, percent: 0 }
  const start = parseDayKey(goal.startDate) ?? startOfDay(new Date())
  const endDate = new Date()
  let minutes = 0
  if (goal.period === 'day') {
    minutes = minutesOnDay(sessions, toDayKey())
  } else if (goal.period === 'week') {
    minutes = minutesInRange(sessions, startOfWeek(), startOfDay())
  } else {
    minutes = minutesInRange(sessions, startOfMonth(), startOfDay())
  }
  if (goal.subjectId) {
    minutes = sessions
      .filter((session) => session.subjectId === goal.subjectId)
      .reduce((acc, session) => {
        if (goal.period === 'day') return session.date === toDayKey() ? acc + sessionMinutes(session) : acc
        if (goal.period === 'week') {
          const day = parseDayKey(session.date)
          return day && day >= startOfWeek() && day <= startOfDay() ? acc + sessionMinutes(session) : acc
        }
        const day = parseDayKey(session.date)
        return day && day >= startOfMonth() && day <= startOfDay() ? acc + sessionMinutes(session) : acc
      }, 0)
  }
  const target = Number(goal.targetMinutes) || 0
  return {
    minutes: Math.round(minutes),
    target,
    percent: target ? Math.min(100, Math.round((minutes / target) * 100)) : 0,
    created: endDate >= start,
  }
}
