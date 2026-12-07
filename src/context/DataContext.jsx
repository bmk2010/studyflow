import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as db from '../db/database.js'
import * as remote from '../db/remote.js'
import { ensureAnonymousUser, isSupabaseConfigured } from '../db/supabase.js'
import { DEFAULT_SETTINGS } from '../lib/constants.js'
import { toDayKey } from '../lib/date.js'
import { SUBJECT_COLORS, buildStats } from '../lib/stats.js'
import { uid } from '../lib/utils.js'
import { useToast } from './ToastContext.jsx'

const DataContext = createContext(null)

const USER_ID_KEY = 'studyflow:user-id'

const sortSessions = (list) =>
  [...list].sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())

const sortTasks = (list) =>
  [...list].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1
    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate)
    if (a.dueDate && !b.dueDate) return -1
    if (!a.dueDate && b.dueDate) return 1
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })

const hasLocalData = (workspace) =>
  Boolean(
    workspace &&
      (workspace.sessions.length ||
        workspace.tasks.length ||
        workspace.subjects.length ||
        workspace.goals.length ||
        workspace.settings),
  )

/** Mirror a full workspace into IndexedDB so the app still opens offline. */
async function writeCache(workspace) {
  await Promise.all([
    db.clearStore(db.STORES.sessions),
    db.clearStore(db.STORES.tasks),
    db.clearStore(db.STORES.subjects),
    db.clearStore(db.STORES.goals),
  ])
  await Promise.all([
    db.putMany(db.STORES.sessions, workspace.sessions ?? []),
    db.putMany(db.STORES.tasks, workspace.tasks ?? []),
    db.putMany(db.STORES.subjects, workspace.subjects ?? []),
    db.putMany(db.STORES.goals, workspace.goals ?? []),
  ])
  if (workspace.settings) await db.setMeta('settings', workspace.settings)
  else await db.deleteMeta('settings')
}

export function DataProvider({ children }) {
  const toast = useToast()
  const [userId, setUserId] = useState(null)
  const [sessions, setSessions] = useState([])
  const [tasks, setTasks] = useState([])
  const [subjects, setSubjects] = useState([])
  const [goals, setGoals] = useState([])
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true

    const apply = (workspace) => {
      setSessions(sortSessions(workspace.sessions ?? []))
      setTasks(sortTasks(workspace.tasks ?? []))
      setSubjects(workspace.subjects ?? [])
      setGoals(workspace.goals ?? [])
      setSettings({ ...DEFAULT_SETTINGS, ...(workspace.settings || {}) })
    }

    ;(async () => {
      let local = null
      try {
        const [storedSessions, storedTasks, storedSubjects, storedGoals, storedSettings] = await Promise.all([
          db.getAll(db.STORES.sessions),
          db.getAll(db.STORES.tasks),
          db.getAll(db.STORES.subjects),
          db.getAll(db.STORES.goals),
          db.getMeta('settings'),
        ])
        local = {
          sessions: storedSessions,
          tasks: storedTasks,
          subjects: storedSubjects,
          goals: storedGoals,
          settings: storedSettings,
        }
      } catch {
        local = null
      }

      // No Supabase env configured: keep working exactly as before, local only.
      if (!isSupabaseConfigured) {
        if (local) apply(local)
        else setError('Could not load your data.')
        setLoading(false)
        return
      }

      try {
        const user = await ensureAnonymousUser()
        if (!user) throw new Error('Could not create your guest workspace.')
        if (!active) return
        setUserId(user.id)
        try {
          window.localStorage.setItem(USER_ID_KEY, user.id)
          await db.setMeta('userId', user.id)
        } catch {
          // Storage being blocked should not stop the session.
        }

        let workspace = await remote.fetchWorkspace(user.id)

        // First cloud run for a browser that already has local data: adopt it.
        const remoteEmpty =
          !workspace.sessions.length &&
          !workspace.tasks.length &&
          !workspace.subjects.length &&
          !workspace.goals.length &&
          !workspace.settings
        if (remoteEmpty && hasLocalData(local)) {
          try {
            await remote.pushWorkspace(user.id, local)
            workspace = local
          } catch (err) {
            toast.error(err?.message || 'Could not copy your local data to the cloud.')
          }
        }

        if (!active) return
        apply(workspace)
        await writeCache(workspace).catch(() => {})
      } catch (err) {
        if (!active) return
        if (local) {
          apply(local)
          toast.error(err?.message || 'Cloud sync is unavailable — showing data saved on this device.')
        } else {
          setError(err?.message || 'Could not load your data.')
        }
      } finally {
        if (active) setLoading(false)
      }
    })()

    return () => {
      active = false
    }
  }, [toast])

  /** Cloud write that reports failures without breaking the local-first UI. */
  const saveCloud = useCallback(
    async (operation, message) => {
      if (!isSupabaseConfigured || !userId) return false
      try {
        await operation(userId)
        return true
      } catch (err) {
        toast.error(err?.message || message || 'Could not sync this change to the cloud.')
        return false
      }
    },
    [toast, userId],
  )

  const addSession = useCallback(
    async (payload) => {
      const endedAt = payload.endedAt ?? Date.now()
      const startedAt = payload.startedAt ?? endedAt - (payload.durationSeconds || 0) * 1000
      const session = {
        id: uid(),
        subjectId: payload.subjectId || null,
        mode: payload.mode || 'stopwatch',
        durationSeconds: Math.max(0, Math.round(payload.durationSeconds || 0)),
        startedAt: new Date(startedAt).toISOString(),
        endedAt: new Date(endedAt).toISOString(),
        date: toDayKey(endedAt),
        notes: payload.notes?.trim() || '',
        createdAt: new Date().toISOString(),
      }
      await db.putOne(db.STORES.sessions, session)
      setSessions((current) => sortSessions([session, ...current]))
      await saveCloud((id) => remote.saveSession(session, id), 'Could not save this session to the cloud.')
      return session
    },
    [saveCloud],
  )

  const deleteSession = useCallback(
    async (id) => {
      try {
        await db.deleteOne(db.STORES.sessions, id)
        setSessions((current) => current.filter((session) => session.id !== id))
        await saveCloud((ownerId) => remote.removeRow('sessions', id))
        toast.success('Session deleted')
      } catch (err) {
        toast.error(err?.message || 'Could not delete the session.')
      }
    },
    [saveCloud, toast],
  )

  const addTask = useCallback(
    async (payload) => {
      const task = {
        id: uid(),
        title: payload.title.trim(),
        notes: payload.notes?.trim() || '',
        subjectId: payload.subjectId || null,
        priority: payload.priority || 'medium',
        dueDate: payload.dueDate || null,
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      }
      await db.putOne(db.STORES.tasks, task)
      setTasks((current) => sortTasks([task, ...current]))
      await saveCloud((id) => remote.saveTask(task, id), 'Could not save this task to the cloud.')
      return task
    },
    [saveCloud],
  )

  const updateTask = useCallback(
    async (id, patch) => {
      setTasks((current) => {
        const next = current.map((task) => {
          if (task.id !== id) return task
          return { ...task, ...patch }
        })
        return sortTasks(next)
      })
      const existing = await db.getOne(db.STORES.tasks, id)
      if (!existing) return
      const merged = { ...existing, ...patch }
      await db.putOne(db.STORES.tasks, merged)
      await saveCloud((ownerId) => remote.saveTask(merged, ownerId), 'Could not update this task in the cloud.')
    },
    [saveCloud],
  )

  const toggleTask = useCallback(
    async (id) => {
      const task = tasks.find((item) => item.id === id)
      if (!task) return
      const patch = task.completed
        ? { completed: false, completedAt: null }
        : { completed: true, completedAt: new Date().toISOString() }
      try {
        await updateTask(id, patch)
        if (patch.completed) toast.success('Task completed')
      } catch (err) {
        toast.error(err?.message || 'Could not update the task.')
      }
    },
    [tasks, toast, updateTask],
  )

  const deleteTask = useCallback(
    async (id) => {
      try {
        await db.deleteOne(db.STORES.tasks, id)
        setTasks((current) => current.filter((task) => task.id !== id))
        await saveCloud((ownerId) => remote.removeRow('tasks', id))
        toast.success('Task deleted')
      } catch (err) {
        toast.error(err?.message || 'Could not delete the task.')
      }
    },
    [saveCloud, toast],
  )

  const addSubject = useCallback(
    async (payload) => {
      const usedColors = new Set(subjects.map((subject) => subject.color))
      const subject = {
        id: uid(),
        name: payload.name.trim(),
        color: payload.color || SUBJECT_COLORS.find((color) => !usedColors.has(color)) || SUBJECT_COLORS[0],
        description: payload.description?.trim() || '',
        createdAt: new Date().toISOString(),
      }
      await db.putOne(db.STORES.subjects, subject)
      setSubjects((current) => [...current, subject])
      await saveCloud((id) => remote.saveSubject(subject, id), 'Could not save this subject to the cloud.')
      return subject
    },
    [saveCloud, subjects],
  )

  const updateSubject = useCallback(
    async (id, patch) => {
      const existing = await db.getOne(db.STORES.subjects, id)
      if (!existing) return
      const merged = { ...existing, ...patch }
      await db.putOne(db.STORES.subjects, merged)
      setSubjects((current) => current.map((subject) => (subject.id === id ? merged : subject)))
      await saveCloud((ownerId) => remote.saveSubject(merged, ownerId), 'Could not update this subject in the cloud.')
    },
    [saveCloud],
  )

  const deleteSubject = useCallback(
    async (id) => {
      try {
        const affectedTasks = tasks.filter((task) => task.subjectId === id)
        await Promise.all(
          affectedTasks.map((task) => db.putOne(db.STORES.tasks, { ...task, subjectId: null })),
        )
        await db.deleteOne(db.STORES.subjects, id)
        setSubjects((current) => current.filter((subject) => subject.id !== id))
        setTasks((current) => sortTasks(current.map((task) => (task.subjectId === id ? { ...task, subjectId: null } : task))))
        // The tasks.subject_id foreign key is ON DELETE SET NULL in Postgres.
        await saveCloud((ownerId) => remote.removeRow('subjects', id))
        toast.success('Subject removed', {
          title: affectedTasks.length ? `${affectedTasks.length} task(s) unassigned` : undefined,
        })
      } catch (err) {
        toast.error(err?.message || 'Could not delete the subject.')
      }
    },
    [tasks, saveCloud, toast],
  )

  const addGoal = useCallback(
    async (payload) => {
      const goal = {
        id: uid(),
        title: payload.title.trim(),
        period: payload.period || 'week',
        targetMinutes: Math.max(1, Number(payload.targetMinutes) || 0),
        subjectId: payload.subjectId || null,
        startDate: toDayKey(),
        createdAt: new Date().toISOString(),
      }
      await db.putOne(db.STORES.goals, goal)
      setGoals((current) => [goal, ...current])
      await saveCloud((id) => remote.saveGoal(goal, id), 'Could not save this goal to the cloud.')
      return goal
    },
    [saveCloud],
  )

  const updateGoal = useCallback(
    async (id, patch) => {
      const existing = await db.getOne(db.STORES.goals, id)
      if (!existing) return
      const merged = { ...existing, ...patch }
      await db.putOne(db.STORES.goals, merged)
      setGoals((current) => current.map((goal) => (goal.id === id ? merged : goal)))
      await saveCloud((ownerId) => remote.saveGoal(merged, ownerId), 'Could not update this goal in the cloud.')
    },
    [saveCloud],
  )

  const deleteGoal = useCallback(
    async (id) => {
      try {
        await db.deleteOne(db.STORES.goals, id)
        setGoals((current) => current.filter((goal) => goal.id !== id))
        await saveCloud((ownerId) => remote.removeRow('goals', id))
        toast.success('Goal deleted')
      } catch (err) {
        toast.error(err?.message || 'Could not delete the goal.')
      }
    },
    [saveCloud, toast],
  )

  const updateSettings = useCallback(
    async (patch) => {
      const next = { ...DEFAULT_SETTINGS, ...settings, ...patch }
      setSettings(next)
      try {
        await db.setMeta('settings', next)
      } catch (err) {
        toast.error(err?.message || 'Could not save your settings.')
      }
      await saveCloud((ownerId) => remote.saveSettings(ownerId, next), 'Could not save your settings to the cloud.')
      return next
    },
    [saveCloud, settings, toast],
  )

  const importData = useCallback(
    async (payload) => {
      const incoming = {
        sessions: Array.isArray(payload.sessions) ? payload.sessions : [],
        tasks: Array.isArray(payload.tasks) ? payload.tasks : [],
        subjects: Array.isArray(payload.subjects) ? payload.subjects : [],
        goals: Array.isArray(payload.goals) ? payload.goals : [],
      }
      const nextSettings = { ...DEFAULT_SETTINGS, ...(payload.settings || {}) }

      // Cloud first: if that fails, this device's data is left untouched.
      if (isSupabaseConfigured && userId) {
        await remote.replaceWorkspace(userId, { ...incoming, settings: nextSettings })
      }

      await Promise.all([
        db.clearStore(db.STORES.sessions),
        db.clearStore(db.STORES.tasks),
        db.clearStore(db.STORES.subjects),
        db.clearStore(db.STORES.goals),
      ])
      await Promise.all([
        db.putMany(db.STORES.sessions, incoming.sessions),
        db.putMany(db.STORES.tasks, incoming.tasks),
        db.putMany(db.STORES.subjects, incoming.subjects),
        db.putMany(db.STORES.goals, incoming.goals),
      ])
      await db.setMeta('settings', nextSettings)

      setSessions(sortSessions(incoming.sessions))
      setTasks(sortTasks(incoming.tasks))
      setSubjects(incoming.subjects)
      setGoals(incoming.goals)
      setSettings(nextSettings)
    },
    [userId],
  )

  const resetAll = useCallback(async () => {
    await db.clearAll()
    setSessions([])
    setTasks([])
    setSubjects([])
    setGoals([])
    setSettings(DEFAULT_SETTINGS)
    if (isSupabaseConfigured && userId) {
      await saveCloud((ownerId) => remote.clearWorkspace(ownerId), 'Could not clear your cloud data.')
    }
  }, [saveCloud, userId])

  const subjectMap = useMemo(() => new Map(subjects.map((subject) => [subject.id, subject])), [subjects])

  const stats = useMemo(
    () => buildStats({ sessions, tasks, subjects, settings }),
    [sessions, tasks, subjects, settings],
  )

  const value = useMemo(
    () => ({
      loading,
      error,
      userId,
      sessions,
      tasks,
      subjects,
      goals,
      settings,
      subjectMap,
      stats,
      addSession,
      deleteSession,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addSubject,
      updateSubject,
      deleteSubject,
      addGoal,
      updateGoal,
      deleteGoal,
      updateSettings,
      importData,
      resetAll,
    }),
    [
      loading,
      error,
      userId,
      sessions,
      tasks,
      subjects,
      goals,
      settings,
      subjectMap,
      stats,
      addSession,
      deleteSession,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addSubject,
      updateSubject,
      deleteSubject,
      addGoal,
      updateGoal,
      deleteGoal,
      updateSettings,
      importData,
      resetAll,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData must be used inside DataProvider')
  return context
}
