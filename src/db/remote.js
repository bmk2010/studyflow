import { supabase } from './supabase.js'

/**
 * Translation layer between the app's camelCase objects and the snake_case
 * Postgres tables from supabase/schema.sql. RLS already scopes every query to
 * the signed-in user; the user_id filters here just keep queries explicit.
 */

function fail(error, action) {
  throw new Error(error?.message || `Could not ${action}.`)
}

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured.')
}

async function upsertRows(table, rows, action) {
  const list = Array.isArray(rows) ? rows : [rows]
  if (!list.length) return
  const { error } = await supabase.from(table).upsert(list)
  if (error) fail(error, action)
}

// ---------------------------------------------------------------- mappers

function sessionRow(session, userId) {
  return {
    id: session.id,
    ...(userId ? { user_id: userId } : null),
    subject_id: session.subjectId || null,
    mode: session.mode || 'stopwatch',
    duration_seconds: Math.max(0, Math.round(Number(session.durationSeconds) || 0)),
    started_at: session.startedAt,
    ended_at: session.endedAt,
    study_date: session.date,
    notes: session.notes ?? '',
    created_at: session.createdAt,
  }
}

function fromSessionRow(row) {
  return {
    id: row.id,
    subjectId: row.subject_id,
    mode: row.mode,
    durationSeconds: row.duration_seconds,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    date: row.study_date,
    notes: row.notes ?? '',
    createdAt: row.created_at,
  }
}

function taskRow(task, userId) {
  return {
    id: task.id,
    ...(userId ? { user_id: userId } : null),
    subject_id: task.subjectId || null,
    title: task.title,
    notes: task.notes ?? '',
    priority: task.priority || 'medium',
    due_date: task.dueDate || null,
    completed: Boolean(task.completed),
    created_at: task.createdAt,
    completed_at: task.completedAt || null,
  }
}

function fromTaskRow(row) {
  return {
    id: row.id,
    subjectId: row.subject_id,
    title: row.title,
    notes: row.notes ?? '',
    priority: row.priority,
    dueDate: row.due_date,
    completed: row.completed,
    createdAt: row.created_at,
    completedAt: row.completed_at,
  }
}

function subjectRow(subject, userId) {
  return {
    id: subject.id,
    ...(userId ? { user_id: userId } : null),
    name: subject.name,
    color: subject.color,
    description: subject.description ?? '',
    created_at: subject.createdAt,
  }
}

function fromSubjectRow(row) {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    description: row.description ?? '',
    createdAt: row.created_at,
  }
}

function goalRow(goal, userId) {
  return {
    id: goal.id,
    ...(userId ? { user_id: userId } : null),
    title: goal.title,
    period: goal.period || 'week',
    target_minutes: Math.max(1, Math.round(Number(goal.targetMinutes) || 0)),
    subject_id: goal.subjectId || null,
    start_date: goal.startDate,
    created_at: goal.createdAt,
  }
}

function fromGoalRow(row) {
  return {
    id: row.id,
    title: row.title,
    period: row.period,
    targetMinutes: row.target_minutes,
    subjectId: row.subject_id,
    startDate: row.start_date,
    createdAt: row.created_at,
  }
}

// ---------------------------------------------------------------- reads

export async function fetchWorkspace(userId) {
  requireClient()
  const [sessions, tasks, subjects, goals, settings] = await Promise.all([
    supabase.from('sessions').select('*').eq('user_id', userId).order('started_at', { ascending: false }),
    supabase.from('tasks').select('*').eq('user_id', userId),
    supabase.from('subjects').select('*').eq('user_id', userId),
    supabase.from('goals').select('*').eq('user_id', userId),
    supabase.from('settings').select('data').eq('user_id', userId).maybeSingle(),
  ])

  for (const result of [sessions, tasks, subjects, goals, settings]) {
    if (result.error) fail(result.error, 'load your data')
  }

  return {
    sessions: (sessions.data ?? []).map(fromSessionRow),
    tasks: (tasks.data ?? []).map(fromTaskRow),
    subjects: (subjects.data ?? []).map(fromSubjectRow),
    goals: (goals.data ?? []).map(fromGoalRow),
    settings: settings.data?.data ?? null,
  }
}

// ---------------------------------------------------------------- writes

export function saveSession(session, userId) {
  return upsertRows('sessions', sessionRow(session, userId), 'save this session')
}

export function saveTask(task, userId) {
  return upsertRows('tasks', taskRow(task, userId), 'save this task')
}

export function saveSubject(subject, userId) {
  return upsertRows('subjects', subjectRow(subject, userId), 'save this subject')
}

export function saveGoal(goal, userId) {
  return upsertRows('goals', goalRow(goal, userId), 'save this goal')
}

export function saveSettings(userId, settings) {
  requireClient()
  return supabase
    .from('settings')
    .upsert({ user_id: userId, data: settings }, { onConflict: 'user_id' })
    .then(({ error }) => {
      if (error) fail(error, 'save your settings')
    })
}

export async function removeRow(table, id) {
  requireClient()
  const { error } = await supabase.from(table).delete().eq('id', id)
  if (error) fail(error, 'delete this item')
}

// ---------------------------------------------------------------- bulk

/** Used once, when an existing local-only workspace becomes a cloud workspace. */
export async function pushWorkspace(userId, workspace) {
  requireClient()
  const subjects = (workspace.subjects ?? []).map((subject) => subjectRow(subject, userId))
  const tasks = (workspace.tasks ?? []).map((task) => taskRow(task, userId))
  const sessions = (workspace.sessions ?? []).map((session) => sessionRow(session, userId))
  const goals = (workspace.goals ?? []).map((goal) => goalRow(goal, userId))

  // Subjects first: tasks/sessions/goals reference them.
  await upsertRows('subjects', subjects, 'save your subjects')
  await upsertRows('tasks', tasks, 'save your tasks')
  await upsertRows('sessions', sessions, 'save your sessions')
  await upsertRows('goals', goals, 'save your goals')
  if (workspace.settings) await saveSettings(userId, workspace.settings)
}

export async function clearWorkspace(userId) {
  requireClient()
  // Delete children first so subject deletes never need to cascade.
  for (const table of ['tasks', 'sessions', 'goals', 'subjects', 'settings']) {
    const { error } = await supabase.from(table).delete().eq('user_id', userId)
    if (error) fail(error, 'clear your data')
  }
}

export async function replaceWorkspace(userId, workspace) {
  await clearWorkspace(userId)
  await pushWorkspace(userId, workspace)
}
