// Temporary verification script — deleted after running.
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY

const makeClient = () =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

async function signIn(client, label) {
  const { data, error } = await client.auth.signInAnonymously()
  if (error) throw new Error(`${label} signInAnonymously failed: ${error.message}`)
  return data.user
}

const checks = []
const check = (name, ok, detail = '') => {
  checks.push({ name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

const ids = { subject: randomUUID(), task: randomUUID(), session: randomUUID(), goal: randomUUID() }
const now = new Date()
const started = new Date(now.getTime() - 25 * 60 * 1000)

const a = makeClient()
const userA = await signIn(a, 'A')
check('anonymous sign-in', Boolean(userA?.id), `user ${userA.id.slice(0, 8)}…, is_anonymous=${userA.is_anonymous}`)

// --- insert
const subject = await a
  .from('subjects')
  .insert({ id: ids.subject, name: 'Verification subject', color: '#45E0B0', description: 'temp' })
  .select('*')
  .single()
check('insert subject (user_id defaulted)', !subject.error && subject.data.user_id === userA.id, subject.error?.message)

const task = await a
  .from('tasks')
  .insert({
    id: ids.task,
    subject_id: ids.subject,
    title: 'Verification task',
    notes: 'temp',
    priority: 'high',
    due_date: '2026-12-20',
    completed: false,
  })
  .select('*')
  .single()
check('insert task with subject FK', !task.error, task.error?.message)

const session = await a
  .from('sessions')
  .insert({
    id: ids.session,
    subject_id: ids.subject,
    mode: 'pomodoro',
    duration_seconds: 1500,
    started_at: started.toISOString(),
    ended_at: now.toISOString(),
    study_date: '2026-12-08',
    notes: 'temp',
  })
  .select('*')
  .single()
check('insert session', !session.error, session.error?.message)

const goal = await a
  .from('goals')
  .insert({
    id: ids.goal,
    title: 'Verification goal',
    period: 'week',
    target_minutes: 600,
    subject_id: ids.subject,
    start_date: '2026-12-08',
  })
  .select('*')
  .single()
check('insert goal', !goal.error, goal.error?.message)

const settings1 = await a
  .from('settings')
  .upsert({ user_id: userA.id, data: { dailyGoalMinutes: 120, weeklyGoalMinutes: 600 } }, { onConflict: 'user_id' })
  .select('*')
  .single()
check('insert settings', !settings1.error && settings1.data.data.dailyGoalMinutes === 120, settings1.error?.message)
const firstUpdatedAt = settings1.data?.updated_at

await new Promise((resolve) => setTimeout(resolve, 1100))
const settings2 = await a
  .from('settings')
  .upsert({ user_id: userA.id, data: { dailyGoalMinutes: 90 } }, { onConflict: 'user_id' })
  .select('*')
  .single()
check(
  'settings upsert + updated_at trigger',
  !settings2.error && settings2.data.data.dailyGoalMinutes === 90 && settings2.data.updated_at !== firstUpdatedAt,
  settings2.error?.message,
)

// --- read back and check the shape the app maps from
const read = await a
  .from('sessions')
  .select('id, subject_id, mode, duration_seconds, started_at, ended_at, study_date, notes, created_at')
  .eq('id', ids.session)
  .single()
check(
  'session row has snake_case columns the client maps',
  !read.error && read.data.duration_seconds === 1500 && read.data.study_date === '2026-12-08',
  read.error?.message,
)

// --- delete subject: FK should null the children, not fail
const delSubject = await a.from('subjects').delete().eq('id', ids.subject)
check('delete subject', !delSubject.error, delSubject.error?.message)
const taskAfter = await a.from('tasks').select('subject_id').eq('id', ids.task).single()
check('task.subject_id set null on subject delete', !taskAfter.error && taskAfter.data.subject_id === null)

// --- other users cannot see or write your rows
const b = makeClient()
const userB = await signIn(b, 'B')
const leak = await b.from('tasks').select('id')
check('RLS: second visitor sees zero foreign rows', !leak.error && leak.data.length === 0, leak.error?.message)

const forge = await b.from('tasks').insert({ user_id: userA.id, title: 'forged' })
check('RLS: cannot insert as another user', Boolean(forge.error), forge.error ? `blocked (${forge.error.code})` : 'INSERTED — leak!')

const steal = await b.from('tasks').update({ title: 'hijacked' }).eq('id', ids.task)
const stillOwned = await a.from('tasks').select('title').eq('id', ids.task).single()
check(
  'RLS: cannot update another user row',
  !steal.error && stillOwned.data.title === 'Verification task',
  `update returned ${steal.data?.length ?? '?'} rows`,
)

// --- cleanup
await a.from('tasks').delete().eq('id', ids.task)
await a.from('sessions').delete().eq('id', ids.session)
await a.from('goals').delete().eq('id', ids.goal)
await a.from('settings').delete().eq('user_id', userA.id)
const left = await Promise.all([
  a.from('tasks').select('id', { count: 'exact', head: true }),
  a.from('sessions').select('id', { count: 'exact', head: true }),
  a.from('subjects').select('id', { count: 'exact', head: true }),
  a.from('goals').select('id', { count: 'exact', head: true }),
  a.from('settings').select('user_id', { count: 'exact', head: true }),
])
check('cleanup left no test rows', left.every((r) => (r.count ?? 0) === 0))

await a.auth.signOut()
await b.auth.signOut()

const failed = checks.filter((c) => !c.ok)
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`)
if (failed.length) process.exitCode = 1
