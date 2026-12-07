import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as db from '../db/database.js'
import { DEFAULT_SETTINGS } from '../lib/constants.js'
import { useData } from './DataContext.jsx'
import { useToast } from './ToastContext.jsx'
import {
  clearFocusNotification,
  ensureNotificationPermission,
  initTimerNotifications,
  showFocusFinished,
  showFocusPaused,
  showFocusRunning,
} from '../lib/notifications.js'

const TimerContext = createContext(null)
const TIMER_KEY = 'timer'

const DEFAULT_TIMER = {
  mode: 'stopwatch', // stopwatch | pomodoro | countdown
  status: 'idle', // idle | running | paused
  accumulatedMs: 0, // time banked before the current run segment
  runStartedAt: null, // epoch ms of the current run segment
  targetMs: null, // countdown / pomodoro target
  subjectId: '',
  notes: '',
  phase: 'focus', // pomodoro phase: focus | break | longBreak
  round: 1, // focus round inside the current pomodoro cycle
  sessionStartedAt: null, // epoch ms when the current session began
  countdownMinutes: 30,
}

const MIN_SAVE_SECONDS = 10

function getElapsed(timer, at = Date.now()) {
  const banked = Number(timer.accumulatedMs) || 0
  const live = timer.status === 'running' && timer.runStartedAt ? Math.max(0, at - timer.runStartedAt) : 0
  return Math.max(0, banked + live)
}

function phaseMinutes(phase, settings) {
  if (phase === 'focus') return Number(settings.pomodoroFocus) || 25
  if (phase === 'longBreak') return Number(settings.pomodoroLongBreak) || 15
  return Number(settings.pomodoroBreak) || 5
}

function phaseTargetMs(phase, settings) {
  return phaseMinutes(phase, { ...DEFAULT_SETTINGS, ...settings }) * 60 * 1000
}

function nextPhaseState(timer, settings) {
  const interval = Math.max(2, Number(settings.longBreakInterval) || 4)
  if (timer.phase === 'focus') {
    const isLong = timer.round >= interval
    const phase = isLong ? 'longBreak' : 'break'
    return { phase, round: isLong ? interval : timer.round }
  }
  const round = timer.phase === 'longBreak' ? 1 : Math.max(1, timer.round + 1)
  return { phase: 'focus', round }
}

function playChime(enabled) {
  if (!enabled) return
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const tones = [660, 880]
    tones.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      const start = now + index * 0.16
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34)
      oscillator.connect(gain)
      gain.connect(ctx.destination)
      oscillator.start(start)
      oscillator.stop(start + 0.36)
    })
    window.setTimeout(() => ctx.close().catch(() => {}), 1400)
  } catch {
    /* Audio is a nice-to-have; never let it break a session. */
  }
}

export function TimerProvider({ children }) {
  const { addSession, settings, loading, subjectMap } = useData()
  const toast = useToast()
  const [timer, setTimer] = useState(DEFAULT_TIMER)
  const [now, setNow] = useState(() => Date.now())
  const [ready, setReady] = useState(false)

  const timerRef = useRef(timer)
  const settingsRef = useRef(settings)
  const finishingRef = useRef(false)
  const readyRef = useRef(false)
  const addSessionRef = useRef(addSession)
  const subjectsRef = useRef(null)

  timerRef.current = timer
  settingsRef.current = settings
  addSessionRef.current = addSession
  subjectsRef.current = subjectMap

  const elapsedMs = getElapsed(timer, now)
  const targetMs = timer.targetMs
  const remainingMs = targetMs ? Math.max(0, targetMs - elapsedMs) : 0
  const progress = targetMs ? Math.min(1, elapsedMs / targetMs) : 0

  const getSubjectName = useCallback((snapshot) => {
    const map = subjectsRef.current
    if (!map || !snapshot?.subjectId) return ''
    return map.get(snapshot.subjectId)?.name || ''
  }, [])

  const syncNotification = useCallback((snapshot, at = Date.now()) => {
    const elapsed = getElapsed(snapshot, at)
    const remaining = snapshot.targetMs ? Math.max(0, snapshot.targetMs - elapsed) : null
    const phaseLabel = snapshot.mode === 'pomodoro'
      ? snapshot.phase === 'focus'
        ? 'Focus'
        : snapshot.phase === 'longBreak'
          ? 'Long break'
          : 'Short break'
      : null
    const payload = {
      remainingMs: remaining,
      elapsedMs: elapsed,
      mode: snapshot.mode,
      phaseLabel,
      subjectName: getSubjectName(snapshot),
    }
    if (snapshot.status === 'running') void showFocusRunning(payload)
    else if (snapshot.status === 'paused') void showFocusPaused(payload)
    else void clearFocusNotification()
  }, [getSubjectName])

  const saveElapsedSession = useCallback(async (snapshot, durationMs, { startedAt } = {}) => {
    const seconds = Math.round(durationMs / 1000)
    if (seconds < MIN_SAVE_SECONDS) return null
    const endedAt = Date.now()
    const sessionStart = startedAt ?? snapshot.sessionStartedAt ?? endedAt - durationMs
    try {
      return await addSessionRef.current({
        subjectId: snapshot.subjectId || null,
        mode: snapshot.mode,
        durationSeconds: seconds,
        startedAt: sessionStart,
        endedAt,
        notes: snapshot.notes,
      })
    } catch (err) {
      toast.error(err?.message || 'Your session could not be saved.')
      return null
    }
  }, [toast])

  /* Restore persisted timer once stored data is available. */
  useEffect(() => {
    if (loading) return
    let active = true
    ;(async () => {
      try {
        const stored = await db.getMeta(TIMER_KEY)
        if (!active) return
        if (stored && stored.mode && stored.status) {
          const restored = { ...DEFAULT_TIMER, ...stored }
          const elapsed = getElapsed(restored)

          // The target elapsed while the app was closed: honour the goal time.
          if (restored.status === 'running' && restored.targetMs && elapsed >= restored.targetMs) {
            const durationMs = restored.targetMs
            if (restored.mode === 'pomodoro' && restored.phase === 'focus') {
              await saveElapsedSession(
                { ...restored, accumulatedMs: 0, runStartedAt: null },
                durationMs,
                { startedAt: restored.sessionStartedAt ?? Date.now() - durationMs },
              )
            }
            const next =
              restored.mode === 'pomodoro'
                ? nextPhaseState(restored, settingsRef.current)
                : { phase: 'focus', round: 1 }
            setTimer({
              ...restored,
              ...next,
              status: 'idle',
              accumulatedMs: 0,
              runStartedAt: null,
              targetMs:
                restored.mode === 'pomodoro'
                  ? phaseTargetMs(next.phase, settingsRef.current)
                  : restored.targetMs,
              sessionStartedAt: null,
            })
            toast.info('Your session finished while you were away - it has been saved.')
          } else {
            setTimer(restored)
          }
          setNow(Date.now())
        }
      } catch (err) {
        toast.error(err?.message || 'Could not restore your timer.')
      } finally {
        if (active) {
          readyRef.current = true
          setReady(true)
        }
      }
    })()
    return () => {
      active = false
    }
  }, [loading, saveElapsedSession, toast])

  /* Persist timer state on every meaningful change (ticks excluded). */
  useEffect(() => {
    if (!readyRef.current) return
    const handle = window.setTimeout(() => {
      db.setMeta(TIMER_KEY, timer).catch(() => {})
    }, 120)
    return () => window.clearTimeout(handle)
  }, [timer])

  /* Re-render cadence only - never used to compute elapsed time. */
  useEffect(() => {
    if (timer.status !== 'running') return undefined
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') setNow(Date.now())
    }, 1000)
    return () => window.clearInterval(id)
  }, [timer.status])

  useEffect(() => {
    void initTimerNotifications()
  }, [])

  useEffect(() => {
    if (!ready) return
    syncNotification(timer)
  }, [ready, timer.status, timer.mode, timer.phase, timer.subjectId, timer.targetMs, timer.accumulatedMs, timer.runStartedAt, syncNotification])

  /* Catch up after the tab was inactive, throttled or frozen. */
  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === 'visible') setNow(Date.now())
    }
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('focus', sync)
    window.addEventListener('online', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('focus', sync)
      window.removeEventListener('online', sync)
    }
  }, [])

  const handleTargetReached = useCallback(
    async (mode, snapshot) => {
      if (finishingRef.current) return
      finishingRef.current = true
      const currentSettings = settingsRef.current
      try {
        const durationMs = snapshot.targetMs
        if (snapshot.mode === 'pomodoro') {
          if (snapshot.phase === 'focus') {
            await saveElapsedSession(snapshot, durationMs)
          }
          const next = nextPhaseState(snapshot, currentSettings)
          const autoStart = Boolean(currentSettings.autoStartNext)
          setTimer({
            ...snapshot,
            ...next,
            status: autoStart ? 'running' : 'idle',
            accumulatedMs: 0,
            runStartedAt: autoStart ? Date.now() : null,
            targetMs: phaseTargetMs(next.phase, currentSettings),
            sessionStartedAt: null,
          })
          setNow(Date.now())
          playChime(currentSettings.soundEnabled)
          if (snapshot.phase === 'focus') {
            const body = next.phase === 'longBreak' ? 'Time for a long break.' : 'Time for a short break.'
            toast.success(
              next.phase === 'longBreak' ? 'Focus complete - time for a long break.' : 'Focus complete - take a short break.',
              { title: 'Pomodoro finished' },
            )
            void showFocusFinished({ title: 'Focus complete', body })
          } else {
            toast.success('Break over - ready for the next focus round?', { title: 'Break finished' })
          }
        } else {
          await saveElapsedSession(snapshot, mode === 'countdown' ? durationMs : getElapsed(snapshot), {})
          setTimer({
            ...snapshot,
            status: 'idle',
            accumulatedMs: 0,
            runStartedAt: null,
            targetMs: null,
            sessionStartedAt: null,
          })
          setNow(Date.now())
          playChime(currentSettings.soundEnabled)
          toast.success('Countdown complete - session saved.', { title: 'Well done' })
          void showFocusFinished({ title: 'Session complete', body: 'Your countdown session was saved.' })
        }
      } finally {
        finishingRef.current = false
      }
    },
    [saveElapsedSession, toast],
  )

  useEffect(() => {
    if (timer.status !== 'running' || !timer.targetMs) return
    if (elapsedMs >= timer.targetMs) {
      handleTargetReached(timer.mode, timer)
    }
  }, [elapsedMs, timer, handleTargetReached])

  /* Keep the tab title useful while studying. */
  useEffect(() => {
    const base = 'StudyFlow'
    if (timer.status === 'idle') {
      document.title = base
      return undefined
    }
    const update = () => {
      const snap = timerRef.current
      const remaining = snap.targetMs ? Math.max(0, snap.targetMs - getElapsed(snap)) : getElapsed(snap)
      const total = Math.ceil(remaining / 1000)
      const minutes = Math.floor(total / 60)
      const seconds = String(total % 60).padStart(2, '0')
      const prefix = snap.status === 'paused' ? 'Paused' : 'Focus'
      document.title = `${minutes}:${seconds} ${prefix} — ${base}`
    }
    update()
    if (timer.status !== 'running') return () => { document.title = base }
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') update()
    }, 1000)
    return () => {
      window.clearInterval(id)
      document.title = base
    }
  }, [timer.status, timer.targetMs, timer.mode])

  const start = useCallback(() => {
    const current = timerRef.current
    if (current.status === 'running') return
    void ensureNotificationPermission().catch(() => {})
    const at = Date.now()
    const patch = {
      status: 'running',
      runStartedAt: at,
      sessionStartedAt: current.sessionStartedAt ?? at - (current.accumulatedMs || 0),
    }
    if (current.mode === 'pomodoro') {
      const target = current.targetMs ?? phaseTargetMs(current.phase, settingsRef.current)
      patch.targetMs = target
      if (current.accumulatedMs >= target) patch.accumulatedMs = 0
    }
    if (current.mode === 'countdown') {
      const target = current.targetMs ?? (Number(current.countdownMinutes) || 30) * 60000
      patch.targetMs = target
      if (current.accumulatedMs >= target) patch.accumulatedMs = 0
    }
    if (!current.sessionStartedAt) patch.sessionStartedAt = at - (current.accumulatedMs || 0)
    setTimer((prev) => ({ ...prev, ...patch }))
    setNow(at)
  }, [])

  const pause = useCallback(() => {
    const current = timerRef.current
    if (current.status !== 'running') return
    const at = Date.now()
    const next = {
      ...current,
      status: 'paused',
      accumulatedMs: getElapsed(current, at),
      runStartedAt: null,
    }
    setTimer(next)
    setNow(at)
  }, [])

  const toggle = useCallback(() => {
    if (timerRef.current.status === 'running') pause()
    else start()
  }, [pause, start])

  const reset = useCallback(async () => {
    const current = timerRef.current
    const elapsed = getElapsed(current)
    const saved = elapsed >= MIN_SAVE_SECONDS * 1000 ? await saveElapsedSession(current, elapsed) : null
    finishingRef.current = false
    setTimer({
      ...DEFAULT_TIMER,
      mode: current.mode,
      subjectId: current.subjectId,
      notes: current.notes,
      countdownMinutes: current.countdownMinutes,
      targetMs: current.mode === 'countdown' ? (Number(current.countdownMinutes) || 30) * 60000 : null,
      phase: 'focus',
      round: 1,
      status: 'idle',
    })
    setNow(Date.now())
    document.title = 'StudyFlow'
    void clearFocusNotification()
    if (saved) {
      toast.success('Session saved and timer reset.', { title: 'Reset' })
      void showFocusFinished({ title: 'Session saved', body: 'Timer was reset and your session was saved.' })
    } else {
      toast.info('Timer reset.', { title: 'Reset' })
    }
  }, [saveElapsedSession, toast])

  const skipPhase = useCallback(async () => {
    const current = timerRef.current
    if (current.mode !== 'pomodoro') return
    const elapsed = getElapsed(current)
    if (current.phase === 'focus' && elapsed >= MIN_SAVE_SECONDS * 1000) {
      await saveElapsedSession(current, elapsed)
    }
    const next = nextPhaseState(current, settingsRef.current)
    setTimer({
      ...current,
      ...next,
      status: 'idle',
      accumulatedMs: 0,
      runStartedAt: null,
      targetMs: phaseTargetMs(next.phase, settingsRef.current),
      sessionStartedAt: null,
    })
    setNow(Date.now())
  }, [saveElapsedSession])

  const setMode = useCallback(
    async (mode) => {
      const current = timerRef.current
      if (current.mode === mode) return
      const elapsed = getElapsed(current)
      if (elapsed >= MIN_SAVE_SECONDS * 1000) {
        await saveElapsedSession(current, elapsed)
      }
      finishingRef.current = false
      setTimer({
        ...DEFAULT_TIMER,
        mode,
        subjectId: current.subjectId,
        notes: current.notes,
        countdownMinutes: current.countdownMinutes,
        targetMs:
          mode === 'countdown'
            ? (Number(current.countdownMinutes) || 30) * 60000
            : mode === 'pomodoro'
              ? phaseTargetMs('focus', settingsRef.current)
              : null,
      })
      setNow(Date.now())
      document.title = 'StudyFlow'
    },
    [saveElapsedSession],
  )

  const setSubject = useCallback((subjectId) => {
    setTimer((current) => ({ ...current, subjectId }))
  }, [])

  const setNotes = useCallback((notes) => {
    setTimer((current) => ({ ...current, notes }))
  }, [])

  const setCountdownMinutes = useCallback((minutes) => {
    const safe = Math.min(600, Math.max(1, Math.round(Number(minutes) || 1)))
    setTimer((current) => ({
      ...current,
      countdownMinutes: safe,
      status: current.status === 'running' ? current.status : 'idle',
      accumulatedMs: current.status === 'running' ? current.accumulatedMs : 0,
      runStartedAt: current.status === 'running' ? current.runStartedAt : null,
      targetMs: current.mode === 'countdown' && current.status !== 'running' ? safe * 60000 : current.targetMs,
      sessionStartedAt: current.status === 'running' ? current.sessionStartedAt : null,
    }))
    setNow(Date.now())
  }, [])

  /* Keep pomodoro targets in sync with settings while idle. */
  useEffect(() => {
    if (timer.status !== 'idle' || timer.mode !== 'pomodoro') return
    const nextTarget = phaseTargetMs(timer.phase, settings)
    if (Math.abs((timer.targetMs || 0) - nextTarget) > 1000) {
      setTimer((current) => ({ ...current, targetMs: nextTarget }))
    }
  }, [settings, timer.status, timer.mode, timer.phase, timer.targetMs])

  const value = useMemo(
    () => ({
      ready,
      timer,
      elapsedMs,
      remainingMs,
      progress,
      isRunning: timer.status === 'running',
      isPaused: timer.status === 'paused',
      start,
      pause,
      toggle,
      reset,
      skipPhase,
      setMode,
      setSubject,
      setNotes,
      setCountdownMinutes,
      phaseLabel:
        timer.mode === 'pomodoro'
          ? timer.phase === 'focus'
            ? 'Focus'
            : timer.phase === 'longBreak'
              ? 'Long break'
              : 'Short break'
          : null,
      focusMinutes: Number(settings.pomodoroFocus) || 25,
    }),
    [
      ready,
      timer,
      elapsedMs,
      remainingMs,
      progress,
      start,
      pause,
      toggle,
      reset,
      skipPhase,
      setMode,
      setSubject,
      setNotes,
      setCountdownMinutes,
      settings.pomodoroFocus,
    ],
  )

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>
}

export function useTimer() {
  const context = useContext(TimerContext)
  if (!context) throw new Error('useTimer must be used inside TimerProvider')
  return context
}
