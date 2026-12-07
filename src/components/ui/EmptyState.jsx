import { cn } from '../../lib/utils.js'

export default function EmptyState({ icon: Icon, title, description, action, className, compact }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-line/[0.09] bg-line/[0.015] text-center',
        compact ? 'px-5 py-8' : 'px-6 py-14',
        className,
      )}
    >
      {Icon && (
        <div className="mb-4 grid size-11 place-items-center rounded-xl border border-line/[0.08] bg-line/[0.03]">
          <Icon className="size-5 text-mist-500" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-mist-200">{title}</h3>
      {description && <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-mist-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
