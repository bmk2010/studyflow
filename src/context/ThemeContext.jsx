import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'studyflow:theme'
const LIGHT_THEME_COLOR = '#f4f5fa'
const DARK_THEME_COLOR = '#08090c'

const ThemeContext = createContext(null)

function systemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark'
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function resolveTheme(preference) {
  return preference === 'system' ? systemTheme() : preference
}

function applyTheme(theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.classList.toggle('light', theme === 'light')
  root.style.colorScheme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'light' ? LIGHT_THEME_COLOR : DARK_THEME_COLOR)
}

export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system'
    } catch {
      return 'system'
    }
  })
  const [theme, setTheme] = useState(() => resolveTheme(preference))

  useEffect(() => {
    if (preference !== 'system') {
      setTheme(preference)
      return undefined
    }
    const query = window.matchMedia?.('(prefers-color-scheme: light)')
    if (!query) {
      setTheme('dark')
      return undefined
    }
    const update = () => setTheme(query.matches ? 'light' : 'dark')
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [preference])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const setPreference = useCallback((next) => {
    const value = next === 'light' || next === 'dark' ? next : 'system'
    setPreferenceState(value)
    try {
      window.localStorage.setItem(STORAGE_KEY, value)
    } catch {
      /* storage may be unavailable in private mode — the theme still applies for this session */
    }
  }, [])

  const value = useMemo(
    () => ({
      preference,
      setPreference,
      theme,
      isDark: theme === 'dark',
      toggle: () => setPreference(theme === 'dark' ? 'light' : 'dark'),
    }),
    [preference, setPreference, theme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside ThemeProvider')
  return context
}
