import { cn } from '../../lib/utils.js'

export default function Card({ children, className, as: Tag = 'div', glow, ...props }) {
  return (
    <Tag
      className={cn(
        'relative rounded-2xl border border-line/[0.06] bg-ink-850/70 p-5 backdrop-blur-xl',
        'shadow-[var(--shadow-card)]',
        glow && 'overflow-hidden',
        className,
      )}
      {...props}
    >
      {glow && (
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full opacity-40 blur-3xl"
          style={{ background: glow }}
        />
      )}
      {children}
    </Tag>
  )
}

export function CardHeader({ title, subtitle, action, icon: Icon, className }) {
  return (
    <div className={cn('mb-5 flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="size-4 text-mist-500" />}
          <h2 className="truncate text-[15px] font-semibold text-mist-100">{title}</h2>
        </div>
        {subtitle && <p className="mt-1 text-[13px] text-mist-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
