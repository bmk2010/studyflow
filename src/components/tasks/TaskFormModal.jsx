import { useEffect, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Button from '../ui/Button.jsx'
import { Field, Input, Select, Textarea } from '../ui/Field.jsx'
import { PRIORITIES } from '../../lib/constants.js'
import { cn } from '../../lib/utils.js'

const emptyForm = { title: '', notes: '', subjectId: '', priority: 'medium', dueDate: '' }

export default function TaskFormModal({ open, onClose, task, subjects, onSave }) {
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setError('')
    setSaving(false)
    setForm(
      task
        ? {
            title: task.title,
            notes: task.notes || '',
            subjectId: task.subjectId || '',
            priority: task.priority || 'medium',
            dueDate: task.dueDate || '',
          }
        : emptyForm,
    )
  }, [open, task])

  const update = (patch) => setForm((current) => ({ ...current, ...patch }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!form.title.trim()) {
      setError('Give your task a title.')
      return
    }
    setSaving(true)
    try {
      await onSave({
        title: form.title.trim(),
        notes: form.notes.trim(),
        subjectId: form.subjectId || null,
        priority: form.priority,
        dueDate: form.dueDate || null,
      })
      onClose()
    } catch (err) {
      setError(err?.message || 'Could not save the task.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      description={task ? 'Update the details of this task.' : 'Plan what you want to get done.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button type="submit" form="task-form" disabled={saving}>
            {saving ? 'Saving…' : task ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label="Title">
          <Input
            autoFocus
            value={form.title}
            maxLength={140}
            placeholder="e.g. Review chapter 4 — linear algebra"
            onChange={(event) => {
              update({ title: event.target.value })
              if (error) setError('')
            }}
            invalid={Boolean(error)}
          />
          {error && <p className="mt-1.5 text-[12px] text-coral-400">{error}</p>}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Subject">
            <Select value={form.subjectId} onChange={(event) => update({ subjectId: event.target.value })}>
              <option value="">No subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Due date" hint="optional">
            <Input type="date" value={form.dueDate} onChange={(event) => update({ dueDate: event.target.value })} />
          </Field>
        </div>

        <Field label="Priority">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-line/[0.07] bg-line/[0.02] p-1">
            {PRIORITIES.map((priority) => {
              const active = form.priority === priority.value
              return (
                <button
                  key={priority.value}
                  type="button"
                  onClick={() => update({ priority: priority.value })}
                  className={cn(
                    'flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-medium transition',
                    active ? 'bg-line/[0.09] text-mist-100' : 'text-mist-500 hover:text-mist-200',
                  )}
                >
                  <span className="size-1.5 rounded-full" style={{ backgroundColor: priority.color }} />
                  {priority.label}
                </button>
              )
            })}
          </div>
        </Field>

        <Field label="Notes" hint="optional">
          <Textarea
            value={form.notes}
            maxLength={500}
            rows={3}
            placeholder="Add context, resources or a checklist…"
            onChange={(event) => update({ notes: event.target.value })}
          />
        </Field>
      </form>
    </Modal>
  )
}
