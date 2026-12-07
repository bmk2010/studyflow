import { cn } from '../../lib/utils.js'

export default function PageHeader({ title, description, actions, className, children }) {
  return (
    <div className={cn('mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em] text-mist-100 sm:text-[30px]">
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-mist-500">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
