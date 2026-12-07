import { useMemo, useState } from 'react'
import { CalendarDays, CalendarRange, Pencil, Plus, Target, Trash2, TrendingUp } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card, { CardHeader } from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import ProgressBar from '../components/ui/ProgressBar.jsx'
import ProgressRing from '../components/ui/ProgressRing.jsx'
import Modal from '../components/ui/Modal.jsx'
import { Field, Input, Select } from '../components/ui/Field.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import { SubjectPill } from '../components/ui/Badge.jsx'
import { formatDuration, startOfMonth, startOfWeek, toDayKey } from '../lib/date.js'
import { goalProgress, minutesInRange, minutesOnDay } from '../lib/stats.js'

const BUILTIN = [
  {
    key: 'dailyGoalMinutes',
    period: 'day',
    label: 'Daily goal',
    icon: Target,
    colors: ['#B3AAFF', '#7C6CFF'],
    describe: 'Reset every morning',
  },
  {
    key: 'weeklyGoalMinutes',
    period: 'week',
    label: 'Weekly goal',
    icon: CalendarRange,
    colors: ['#45E0B0', '#22C79A'],
    describe: 'Monday to Sunday',
  },
  {
    key: 'monthlyGoalMinutes',
    period: 'month',
    label: 'Monthly goal',
    icon: CalendarDays,
    colors: ['#FFC061', '#FF7A8A'],
    describe: 'Calendar month',
  },
]

const PERIOD_LABEL = { day: 'Daily', week: 'Weekly', month: 'Monthly' }

export default function Goals() {
  const { goals, settings, sessions, subjects, subjectMap, addGoal, updateSettings, deleteGoal } = useData()
  const toast = useToast()
  const [editing, setEditing] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [goalModalOpen, setGoalModalOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [form, setForm] = useState({ title: '', period: 'week', targetMinutes: 600, subjectId: '' })
  const [error, setError] = useState('')

  const todayMinutes = Math.round(minutesOnDay(sessions, toDayKey()))
  const weekMinutes = Math.round(minutesInRange(sessions, startOfWeek(), new Date()))
  const monthMinutes = Math.round(minutesInRange(sessions, startOfMonth(), new Date()))

  const actualFor = (period) => (period === 'day' ? todayMinutes : period === 'week' ? weekMinutes : monthMinutes)

  const progressRows = useMemo(
    () => goals.map((goal) => ({ goal, progress: goalProgress({ sessions, goal }) })),
    [goals, sessions],
  )

  const openEdit = (item) => {
    setEditing(item)
    setEditValue(String(settings[item.key] ?? 0))
  }

  const saveEdit = async (event) => {
    event.preventDefault()
    const minutes = Math.max(1, Math.min(100000, Math.round(Number(editValue) || 0)))
    if (!minutes) return
    await updateSettings({ [editing.key]: minutes })
    toast.success(`${editing.label} updated to ${formatDuration(minutes)}`)
    setEditing(null)
  }

  const handleGoalSubmit = async (event) => {
    event.preventDefault()
    if (!form.title.trim()) {
      setError('Give your goal a name.')
      return
    }
    const target = Math.round(Number(form.targetMinutes) || 0)
    if (target < 1) {
      setError('Target must be at least 1 minute.')
      return
    }
    try {
      await addGoal({
        title: form.title,
        period: form.period,
        targetMinutes: target,
        subjectId: form.subjectId || null,
      })
      toast.success('Goal created')
      setGoalModalOpen(false)
      setForm({ title: '', period: 'week', targetMinutes: 600, subjectId: '' })
      setError('')
    } catch (err) {
      setError(err?.message || 'Could not create the goal.')
    }
  }

  return (
    <div>
      <PageHeader
        title="Goals"
        description="Set the targets that keep your study routine honest."
        actions={
          <Button onClick={() => setGoalModalOpen(true)}>
            <Plus className="size-4" />
            New goal
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {BUILTIN.map((item) => {
          const target = Number(settings[item.key]) || 0
          const actual = actualFor(item.period)
          const percent = target ? Math.min(100, Math.round((actual / target) * 100)) : 0
          const remaining = Math.max(0, target - actual)
          return (
            <Card key={item.key} className="p-5" glow={`radial-gradient(circle, ${item.colors[0]}55, transparent 70%)`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className="grid size-8 place-items-center rounded-lg border border-line/[0.07]"
                    style={{ background: `${item.colors[0]}16`, color: item.colors[0] }}
                  >
                    <item.icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-mist-100">{item.label}</p>
                    <p className="text-[11px] text-mist-600">{item.describe}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  aria-label={`Edit ${item.label}`}
                  className="grid size-7 place-items-center rounded-lg text-mist-500 transition hover:bg-line/[0.07] hover:text-mist-200"
                >
                  <Pencil className="size-3.5" />
                </button>
              </div>

              <div className="mt-4 flex items-center gap-5">
                <ProgressRing value={percent} size={96} strokeWidth={8} colors={item.colors} gradientId={`goal-${item.key}`}>
                  <p className="text-[16px] font-semibold text-mist-100">{percent}%</p>
                </ProgressRing>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-mist-200">
                    {formatDuration(actual)} <span className="text-mist-600">/ {formatDuration(target)}</span>
                  </p>
                  <ProgressBar value={percent} className="mt-2" height="h-1.5" color={`linear-gradient(90deg, ${item.colors[0]}, ${item.colors[1]})`} />
                  <p className="mt-2 text-[11.5px] leading-relaxed text-mist-500">
                    {remaining > 0 ? `${formatDuration(remaining)} to go` : 'Goal reached — well done.'}
                  </p>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardHeader
          title="Personal goals"
          subtitle="Extra targets for a subject, a week or a month"
          icon={TrendingUp}
          action={
            <Button size="sm" variant="secondary" onClick={() => setGoalModalOpen(true)}>
              <Plus className="size-3.5" />
              Add
            </Button>
          }
        />

        {progressRows.length === 0 ? (
          <EmptyState
            icon={Target}
            compact
            title="No personal goals yet"
            description="Create a goal like “40 hours of Calculus this month” and track it automatically."
            action={
              <Button size="sm" onClick={() => setGoalModalOpen(true)}>
                <Plus className="size-3.5" />
                Create a goal
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {progressRows.map(({ goal, progress }) => {
              const subject = subjectMap.get(goal.subjectId)
              return (
                <div
                  key={goal.id}
                  className="group rounded-xl border border-line/[0.06] bg-line/[0.02] p-4 transition hover:border-line/[0.12]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13.5px] font-medium text-mist-100">{goal.title}</p>
                        <span className="rounded-md bg-line/[0.05] px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-mist-500">
                          {PERIOD_LABEL[goal.period]}
                        </span>
                        {subject && <SubjectPill subject={subject} size="sm" />}
                      </div>
                      <p className="mt-1 text-[11.5px] text-mist-500">
                        {formatDuration(progress.minutes)} of {formatDuration(progress.target)} · {progress.percent}%
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(goal)}
                      aria-label={`Delete goal ${goal.title}`}
                      className="grid size-7 shrink-0 place-items-center rounded-lg text-mist-500 transition hover:bg-coral-400/10 hover:text-coral-400"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  <ProgressBar value={progress.percent} className="mt-3" height="h-1.5" />
                </div>
              )
            })}
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Edit ${editing.label.toLowerCase()}` : 'Edit goal'}
        description="This target is used across your dashboard, sidebar and analytics."
        size="sm"
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="builtin-goal-form">
              Save goal
            </Button>
          </>
        }
      >
        <form id="builtin-goal-form" onSubmit={saveEdit} className="space-y-3">
          <Field label="Target minutes" hint={`${Math.round((Number(editValue) || 0) / 60)}h ${(Number(editValue) || 0) % 60}m`}>
            <Input
              type="number"
              min={1}
              max={100000}
              autoFocus
              value={editValue}
              onChange={(event) => setEditValue(event.target.value)}
            />
          </Field>
          <p className="text-[11.5px] text-mist-600">Suggested: 60–180 minutes per day.</p>
        </form>
      </Modal>

      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="New personal goal"
        description="Progress is calculated automatically from your saved sessions."
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setGoalModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="goal-form">
              Create goal
            </Button>
          </>
        }
      >
        <form id="goal-form" onSubmit={handleGoalSubmit} className="space-y-4">
          <Field label="Goal title">
            <Input
              autoFocus
              maxLength={80}
              value={form.title}
              placeholder="e.g. 40 hours of Calculus this month"
              onChange={(event) => {
                setForm((current) => ({ ...current, title: event.target.value }))
                if (error) setError('')
              }}
              invalid={Boolean(error)}
            />
            {error && <p className="mt-1.5 text-[12px] text-coral-400">{error}</p>}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Period">
              <Select
                value={form.period}
                onChange={(event) => setForm((current) => ({ ...current, period: event.target.value }))}
              >
                <option value="day">Daily</option>
                <option value="week">Weekly</option>
                <option value="month">Monthly</option>
              </Select>
            </Field>
            <Field label="Target minutes" hint={formatDuration(Number(form.targetMinutes) || 0)}>
              <Input
                type="number"
                min={1}
                value={form.targetMinutes}
                onChange={(event) => setForm((current) => ({ ...current, targetMinutes: event.target.value }))}
              />
            </Field>
          </div>
          <Field label="Subject" hint="optional">
            <Select
              value={form.subjectId}
              onChange={(event) => setForm((current) => ({ ...current, subjectId: event.target.value }))}
            >
              <option value="">All subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </Select>
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => deleteGoal(pendingDelete.id)}
        title="Delete goal?"
        description={`"${pendingDelete?.title ?? ''}" will be removed. Your study sessions are not affected.`}
        confirmLabel="Delete goal"
      />
    </div>
  )
}
