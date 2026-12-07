import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CheckCircle2, ListChecks, Plus, Search } from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import { Input, Select } from '../components/ui/Field.jsx'
import SegmentedControl from '../components/ui/SegmentedControl.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import TaskRow from '../components/tasks/TaskRow.jsx'
import TaskFormModal from '../components/tasks/TaskFormModal.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import { toDayKey } from '../lib/date.js'

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

export default function Tasks() {
  const { tasks, subjects, subjectMap, addTask, updateTask, toggleTask, deleteTask } = useData()
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [pendingDelete, setPendingDelete] = useState(null)

  const today = toDayKey()

  useEffect(() => {
    if (location.state?.openForm) {
      setEditing(null)
      setFormOpen(true)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return tasks.filter((task) => {
      if (filter === 'active' && task.completed) return false
      if (filter === 'completed' && !task.completed) return false
      if (subjectFilter !== 'all') {
        if (subjectFilter === 'none' ? task.subjectId : task.subjectId !== subjectFilter) return false
      }
      if (term) {
        const haystack = `${task.title} ${task.notes}`.toLowerCase()
        if (!haystack.includes(term)) return false
      }
      return true
    })
  }, [tasks, filter, subjectFilter, query])

  const groups = useMemo(() => {
    const sortGroup = (list) =>
      [...list].sort((a, b) => {
        const priority = (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1)
        if (priority !== 0) return priority
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate)
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })

    const active = filtered.filter((task) => !task.completed)
    const completed = filtered.filter((task) => task.completed)

    const definitions = [
      { key: 'overdue', title: 'Overdue', tone: 'text-coral-400', list: active.filter((task) => task.dueDate && task.dueDate < today) },
      { key: 'today', title: 'Due today', tone: 'text-amberx-400', list: active.filter((task) => task.dueDate === today) },
      { key: 'upcoming', title: 'Upcoming', tone: 'text-mist-400', list: active.filter((task) => task.dueDate && task.dueDate > today) },
      { key: 'someday', title: 'No due date', tone: 'text-mist-400', list: active.filter((task) => !task.dueDate) },
      { key: 'completed', title: 'Completed', tone: 'text-mint-400', list: completed },
    ]

    return definitions
      .map((group) => ({ ...group, list: sortGroup(group.list) }))
      .filter((group) => group.list.length > 0)
  }, [filtered, today])

  const counts = useMemo(
    () => ({
      all: tasks.length,
      active: tasks.filter((task) => !task.completed).length,
      completed: tasks.filter((task) => task.completed).length,
    }),
    [tasks],
  )

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (task) => {
    setEditing(task)
    setFormOpen(true)
  }

  const handleSave = async (payload) => {
    if (editing) {
      await updateTask(editing.id, payload)
      toast.success('Task updated')
    } else {
      await addTask(payload)
      toast.success('Task created')
    }
  }

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Plan every study block with priorities, deadlines and subjects."
        actions={
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            New task
          </Button>
        }
      />

      <Card className="mb-4 p-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist-600" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tasks…"
              className="pl-9"
              aria-label="Search tasks"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: `All ${counts.all ? `(${counts.all})` : ''}`.trim() },
                { value: 'active', label: `Active ${counts.active ? `(${counts.active})` : ''}`.trim() },
                { value: 'completed', label: `Done ${counts.completed ? `(${counts.completed})` : ''}`.trim() },
              ]}
            />
            <Select
              value={subjectFilter}
              onChange={(event) => setSubjectFilter(event.target.value)}
              aria-label="Filter by subject"
              className="w-full sm:w-[168px]"
            >
              <option value="all">All subjects</option>
              <option value="none">No subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {groups.length === 0 ? (
        tasks.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No tasks yet"
            description="Create your first task to plan a focused study session and keep track of deadlines."
            action={
              <Button onClick={openCreate}>
                <Plus className="size-4" />
                Create a task
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={CheckCircle2}
            title={filter === 'completed' ? 'Nothing completed yet' : 'No tasks match'}
            description={
              query || subjectFilter !== 'all'
                ? 'Try a different search term or clear the filters.'
                : filter === 'active'
                  ? 'Everything is checked off. Nice work.'
                  : 'Create a task to get started.'
            }
            action={
              query || subjectFilter !== 'all' ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery('')
                    setSubjectFilter('all')
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button onClick={openCreate}>
                  <Plus className="size-4" />
                  New task
                </Button>
              )
            }
          />
        )
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.key}>
              <div className="mb-2 flex items-center gap-2 px-1">
                <h2 className={`text-[12px] font-semibold uppercase tracking-[0.1em] ${group.tone}`}>
                  {group.title}
                </h2>
                <span className="rounded-md bg-line/[0.05] px-1.5 py-0.5 text-[10.5px] font-semibold text-mist-500">
                  {group.list.length}
                </span>
              </div>
              <div className="space-y-2">
                {group.list.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    subject={subjectMap.get(task.subjectId)}
                    onToggle={toggleTask}
                    onEdit={openEdit}
                    onDelete={setPendingDelete}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <TaskFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        task={editing}
        subjects={subjects}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => deleteTask(pendingDelete.id)}
        title="Delete task?"
        description={`"${pendingDelete?.title ?? ''}" will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete task"
      />
    </div>
  )
}
