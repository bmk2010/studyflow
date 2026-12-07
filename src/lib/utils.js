/** Tiny class-name joiner — keeps JSX readable without extra dependencies. */
export function cn(...values) {
  const out = []
  for (const value of values) {
    if (!value) continue
    if (typeof value === 'string' || typeof value === 'number') {
      out.push(String(value))
    } else if (Array.isArray(value)) {
      const nested = cn(...value)
      if (nested) out.push(nested)
    } else if (typeof value === 'object') {
      for (const [key, enabled] of Object.entries(value)) {
        if (enabled) out.push(key)
      }
    }
  }
  return out.join(' ')
}

export function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function percent(value, total) {
  if (!total) return 0
  return clamp(Math.round((value / total) * 100), 0, 100)
}

export function sum(list, selector = (item) => item) {
  return list.reduce((acc, item) => acc + (Number(selector(item)) || 0), 0)
}
