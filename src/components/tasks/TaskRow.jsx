import { Check, Pencil, Trash2 } from 'lucide-react'
import { cn } from '../../lib/utils.js'
import { relativeDayLabel, toDayKey } from '../../lib/date.js'
import { PRIORITIES } from '../../lib/constants.js'
import Badge, { SubjectPill } from '../ui/Badge.jsx'

export default function TaskRow({ task, subject, onToggle, onEdit, onDelete, compact }) {
  const priority = PRIORITIES.find((item) => item.value === task.priority) ?? PRIORITIES[1]
  const overdue = task.dueDate && !task.completed && task.dueDate < toDayKey()

  return (
    <div
      className={cn(
        'group flex items-start gap-3 rounded-xl border border-line/[0.05] bg-line/[0.02] transition-all duration-200',
        'hover:border-line/[0.1] hover:bg-line/[0.035]',
        compact ? 'p-2.5' : 'p-3.5',
        task.completed && 'opacity-60',
      )}
    >
      <button
        type="button"
        onClick={() => onToggle(task)}
        aria-label={task.completed ? `Mark "${task.title}" as active` : `Complete "${task.title}"`}
        className={cn(
          'mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-md border transition-all duration-200',
          task.completed
            ? 'border-mint-500 bg-mint-500 text-white'
            : 'border-line/20 text-transparent hover:border-mint-400 hover:bg-mint-400/10',
        )}
      >
        <Check className="size-3" strokeWidth={3.2} />
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-[13.5px] font-medium leading-snug text-mist-100',
            task.completed && 'line-through decoration-mist-600',
          )}
        >
          {task.title}
        </p>
        {!compact && task.notes && (
          <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-mist-500">{task.notes}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge color={priority.color} size="sm">
            {priority.label}
          </Badge>
          {subject && <SubjectPill subject={subject} size="sm" />}
          {task.dueDate && (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
                overdue
                  ? 'bg-coral-400/10 text-coral-400'
                  : 'bg-line/[0.04] text-mist-500',
              )}
            >
              {overdue ? 'Overdue · ' : ''}
              {relativeDayLabel(task.dueDate)}
            </span>
          )}
        </div>
      </div>

      {(onEdit || onDelete) && (
        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover:opacity-100 max-sm:opacity-100">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit "${task.title}"`}
              className="grid size-7 place-items-center rounded-lg text-mist-500 transition hover:bg-line/[0.07] hover:text-mist-200"
            >
              <Pencil className="size-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(task)}
              aria-label={`Delete "${task.title}"`}
              className="grid size-7 place-items-center rounded-lg text-mist-500 transition hover:bg-coral-400/10 hover:text-coral-400"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
