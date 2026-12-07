/** Date helpers — all day keys are local-time `YYYY-MM-DD` strings. */

export const DAY_MS = 86400000

export function pad(n) {
  return String(n).padStart(2, '0')
}

export function toDayKey(input = Date.now()) {
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseDayKey(dayKey) {
  if (!dayKey) return null
  const [year, month, day] = dayKey.split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

export function startOfDay(input = new Date()) {
  const date = input instanceof Date ? new Date(input) : new Date(input)
  date.setHours(0, 0, 0, 0)
  return date
}

export function addDays(input, amount) {
  const date = new Date(input)
  date.setDate(date.getDate() + amount)
  return date
}

export function startOfWeek(input = new Date()) {
  const date = startOfDay(input)
  const day = date.getDay() // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day // week starts Monday
  return addDays(date, diff)
}

export function startOfMonth(input = new Date()) {
  const date = startOfDay(input)
  date.setDate(1)
  return date
}

export function daysBetween(start, end) {
  return Math.round((startOfDay(end) - startOfDay(start)) / DAY_MS)
}

export function lastNDays(n, endDate = new Date()) {
  const end = startOfDay(endDate)
  return Array.from({ length: n }, (_, index) => addDays(end, index - (n - 1)))
}

export function formatDayLabel(dayKey, opts = {}) {
  const date = parseDayKey(dayKey)
  if (!date) return ''
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...opts })
}

export function formatWeekday(dayKey, style = 'short') {
  const date = parseDayKey(dayKey)
  if (!date) return ''
  return date.toLocaleDateString('en-US', { weekday: style })
}

export function relativeDayLabel(dayKey) {
  if (!dayKey) return ''
  const today = toDayKey()
  const diff = daysBetween(dayKey, today)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff === 2) return 'In 2 days'
  if (diff < 0) return `${Math.abs(diff)} days ago`
  return formatDayLabel(dayKey, { weekday: 'short' })
}

export function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`
  return `${pad(minutes)}:${pad(seconds)}`
}

/** "2h 35m" / "42m" / "38s" */
export function formatDuration(minutes, { compact = false } = {}) {
  const safe = Math.max(0, Math.round(Number(minutes) || 0))
  if (safe < 1) return compact ? '0m' : '0m'
  const hours = Math.floor(safe / 60)
  const mins = safe % 60
  if (hours === 0) return `${mins}m`
  if (mins === 0) return `${hours}h`
  return `${hours}h ${mins}m`
}

export function formatTimeOfDay(input) {
  const date = new Date(input)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function formatFullDate(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input)
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

export function greeting(input = new Date()) {
  const hour = (input instanceof Date ? input : new Date(input)).getHours()
  if (hour < 5) return 'Still up'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}
