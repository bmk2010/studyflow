import { useMemo, useState } from 'react'
import { BookOpen, Clock, Library, Pencil, Plus, Trash2 } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import { Field, Input, Textarea } from '../components/ui/Field.jsx'
import Modal from '../components/ui/Modal.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import { SUBJECT_COLORS, sessionMinutes } from '../lib/stats.js'
import { cn } from '../lib/utils.js'
import { formatDayLabel, formatDuration } from '../lib/date.js'

function SubjectCard({ subject, metrics, onEdit, onDelete }) {
  return (
    <Card className="group relative overflow-hidden p-5 transition-colors duration-300 hover:border-line/[0.14]">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-16 size-40 rounded-full opacity-25 blur-3xl transition-opacity duration-300 group-hover:opacity-40"
        style={{ background: subject.color }}
      />
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl border text-[15px] font-semibold"
            style={{
              background: `${subject.color}18`,
              borderColor: `${subject.color}30`,
              color: subject.color,
            }}
          >
            {subject.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[14.5px] font-semibold text-mist-100">{subject.name}</h3>
            <p className="text-[11.5px] text-mist-500">
              {metrics.sessionCount} session{metrics.sessionCount === 1 ? '' : 's'}
              {metrics.lastStudied ? ` · last ${formatDayLabel(metrics.lastStudied)}` : ''}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100 max-sm:opacity-100">
          <button
            type="button"
            onClick={() => onEdit(subject)}
            aria-label={`Edit ${subject.name}`}
            className="grid size-7 place-items-center rounded-lg text-mist-500 transition hover:bg-line/[0.07] hover:text-mist-200"
          >
            <Pencil className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(subject)}
            aria-label={`Delete ${subject.name}`}
            className="grid size-7 place-items-center rounded-lg text-mist-500 transition hover:bg-coral-400/10 hover:text-coral-400"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>

      {subject.description && (
        <p className="mt-3 line-clamp-2 text-[12.5px] leading-relaxed text-mist-500">{subject.description}</p>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line/[0.06] pt-3.5">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-mist-600">Studied</p>
          <p className="mt-1 text-[13px] font-semibold text-mist-100">{formatDuration(metrics.minutes)}</p>
        </div>
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-mist-600">Open tasks</p>
          <p className="mt-1 text-[13px] font-semibold text-mist-100">{metrics.openTasks}</p>
        </div>
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-mist-600">Share</p>
          <p className="mt-1 text-[13px] font-semibold text-mist-100">{metrics.share}%</p>
        </div>
      </div>
    </Card>
  )
}

export default function Subjects() {
  const { subjects, sessions, tasks, addSubject, updateSubject, deleteSubject } = useData()
  const toast = useToast()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', color: SUBJECT_COLORS[0] })
  const [error, setError] = useState('')

  const totalMinutes = useMemo(() => sessions.reduce((acc, item) => acc + sessionMinutes(item), 0), [sessions])

  const metricsFor = (subjectId) => {
    const subjectSessions = sessions.filter((session) => session.subjectId === subjectId)
    const minutes = subjectSessions.reduce((acc, item) => acc + sessionMinutes(item), 0)
    const lastStudied = subjectSessions
      .map((session) => session.date)
      .sort()
      .at(-1)
    return {
      minutes: Math.round(minutes),
      sessionCount: subjectSessions.length,
      openTasks: tasks.filter((task) => task.subjectId === subjectId && !task.completed).length,
      share: totalMinutes ? Math.round((minutes / totalMinutes) * 100) : 0,
      lastStudied: lastStudied ?? null,
    }
  }

  const openCreate = () => {
    setEditing(null)
    setForm({
      name: '',
      description: '',
      color: SUBJECT_COLORS.find((color) => !subjects.some((subject) => subject.color === color)) || SUBJECT_COLORS[0],
    })
    setError('')
    setFormOpen(true)
  }

  const openEdit = (subject) => {
    setEditing(subject)
    setForm({ name: subject.name, description: subject.description || '', color: subject.color })
    setError('')
    setFormOpen(true)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const name = form.name.trim()
    if (!name) {
      setError('Subject name is required.')
      return
    }
    const duplicate = subjects.some(
      (subject) => subject.name.toLowerCase() === name.toLowerCase() && subject.id !== editing?.id,
    )
    if (duplicate) {
      setError('A subject with that name already exists.')
      return
    }

    try {
      if (editing) {
        await updateSubject(editing.id, { name, description: form.description.trim(), color: form.color })
        toast.success('Subject updated')
      } else {
        await addSubject({ name, description: form.description, color: form.color })
        toast.success('Subject created')
      }
      setFormOpen(false)
      setEditing(null)
    } catch (err) {
      setError(err?.message || 'Could not save the subject.')
    }
  }

  return (
    <div>
      <PageHeader
        title="Subjects"
        description="Group your study time and tasks by course or topic."
        actions={
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            New subject
          </Button>
        }
      />

      {subjects.length === 0 ? (
        <EmptyState
          icon={Library}
          title="No subjects yet"
          description="Add the subjects you're studying to track where your focus time goes."
          action={
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              Add your first subject
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-line/[0.06] bg-line/[0.02] px-4 py-3 text-[12px] text-mist-500">
            <span className="flex items-center gap-1.5">
              <BookOpen className="size-3.5 text-brand-300" />
              {subjects.length} subject{subjects.length === 1 ? '' : 's'}
            </span>
            <span className="h-3 w-px bg-line/10" />
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-mint-400" />
              {formatDuration(Math.round(totalMinutes))} studied in total
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {subjects.map((subject) => (
              <SubjectCard
                key={subject.id}
                subject={subject}
                metrics={metricsFor(subject.id)}
                onEdit={openEdit}
                onDelete={setPendingDelete}
              />
            ))}
          </div>
        </>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit subject' : 'New subject'}
        description={editing ? 'Update the details of this subject.' : 'Give this subject a name and a color.'}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="subject-form">
              {editing ? 'Save changes' : 'Create subject'}
            </Button>
          </>
        }
      >
        <form id="subject-form" onSubmit={handleSubmit} className="space-y-4">
          <Field label="Name">
            <Input
              autoFocus
              value={form.name}
              maxLength={48}
              placeholder="e.g. Organic Chemistry"
              onChange={(event) => {
                setForm((current) => ({ ...current, name: event.target.value }))
                if (error) setError('')
              }}
              invalid={Boolean(error)}
            />
            {error && <p className="mt-1.5 text-[12px] text-coral-400">{error}</p>}
          </Field>

          <Field label="Description" hint="optional">
            <Textarea
              rows={2}
              maxLength={200}
              value={form.description}
              placeholder="Topics, exam date, resources…"
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            />
          </Field>

          <Field label="Color">
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, color }))}
                  aria-label={`Use color ${color}`}
                  aria-pressed={form.color === color}
                  className={cn(
                    'size-8 rounded-lg border-2 transition-all duration-150 hover:scale-105',
                    form.color === color ? 'border-line/80' : 'border-transparent',
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => deleteSubject(pendingDelete.id)}
        title="Delete subject?"
        description={`"${pendingDelete?.name ?? ''}" will be removed. Recorded sessions keep their history, and any assigned tasks become unassigned.`}
        confirmLabel="Delete subject"
      />
    </div>
  )
}
