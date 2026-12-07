export const isNative = () => typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.())

const NOTIF_ID = 77001
const CHANNEL_ID = 'focus_timer'

let wired = false

async function getLocalNotifications() {
  if (!isNative()) return null
  try {
    const mod = await import('@capacitor/local-notifications')
    return mod.LocalNotifications
  } catch {
    return null
  }
}

export async function initTimerNotifications() {
  const LN = await getLocalNotifications()
  if (!LN || wired) return false
  wired = true
  try {
    await LN.createChannel({
      id: CHANNEL_ID,
      name: 'Focus timer',
      description: 'Ongoing focus session status',
      importance: 3,
      visibility: 1,
      vibration: false,
      lights: false,
    })
  } catch {
    /* channel may already exist or not be supported */
  }
  return true
}

export async function ensureNotificationPermission() {
  const LN = await getLocalNotifications()
  if (!LN) return 'web'
  try {
    const current = await LN.checkPermissions()
    if (current.display === 'granted') return 'granted'
    if (current.display === 'denied') return 'denied'
    const req = await LN.requestPermissions()
    return req.display || 'denied'
  } catch {
    return 'denied'
  }
}

function baseNotification({ title, body, ongoing = false, silent = true }) {
  return {
    id: NOTIF_ID,
    channelId: CHANNEL_ID,
    title,
    body,
    ongoing,
    autoCancel: !ongoing,
        silent,
  }
}

async function showOrUpdate(opts) {
  const LN = await getLocalNotifications()
  if (!LN) return
  const perm = await ensureNotificationPermission()
  if (perm !== 'granted') return
  try {
    await LN.schedule({ notifications: [baseNotification(opts)] })
  } catch {
    /* notification failure must never break timer */
  }
}

function fmtClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = String(total % 60).padStart(2, '0')
  return `${m}:${s}`
}

function labelFor(mode, phaseLabel) {
  if (mode === 'pomodoro') return phaseLabel || 'Focus'
  if (mode === 'countdown') return 'Countdown'
  return 'Focus'
}

export async function showFocusRunning({ remainingMs, elapsedMs, mode, phaseLabel, subjectName }) {
  const label = labelFor(mode, phaseLabel)
  const subject = subjectName ? ` • ${subjectName}` : ''
  const time = remainingMs != null ? `${fmtClock(remainingMs)} left` : `${fmtClock(elapsedMs || 0)} elapsed`
  await showOrUpdate({ title: 'StudyFlow', body: `${label}${subject} — ${time}`, ongoing: true, silent: true })
}

export async function showFocusPaused({ remainingMs, elapsedMs, mode, phaseLabel, subjectName }) {
  const label = labelFor(mode, phaseLabel)
  const subject = subjectName ? ` • ${subjectName}` : ''
  const time = remainingMs != null ? `${fmtClock(remainingMs)} left` : `${fmtClock(elapsedMs || 0)} elapsed`
  await showOrUpdate({ title: `StudyFlow — paused`, body: `${label}${subject} — ${time}`, ongoing: true, silent: true })
}

export async function clearFocusNotification() {
  const LN = await getLocalNotifications()
  if (!LN) return
  try {
    await LN.cancel({ notifications: [{ id: NOTIF_ID }] })
  } catch {
    /* ignore */
  }
}

export async function showFocusFinished({ title = 'Session complete', body = 'Focus session saved.' } = {}) {
  await clearFocusNotification()
  const LN = await getLocalNotifications()
  if (!LN) return
  const perm = await ensureNotificationPermission()
  if (perm !== 'granted') return
  try {
    await LN.schedule({
      notifications: [{
        id: NOTIF_ID + 1,
        channelId: CHANNEL_ID,
        title,
        body,
        ongoing: false,
        autoCancel: true,
              }],
    })
  } catch {
    /* ignore */
  }
}
