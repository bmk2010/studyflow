import { cloneElement, isValidElement, useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../lib/utils.js'

const baseControl =
  'w-full rounded-xl border border-line/[0.08] bg-ink-900/80 px-3.5 text-base text-mist-100 placeholder:text-mist-600 transition-colors duration-200 hover:border-line/[0.14] focus:border-brand-500/60 focus:outline-none focus:ring-2 focus:ring-brand-500/15 disabled:opacity-50 sm:text-sm'

export function Label({ children, htmlFor, hint, className }) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn('mb-1.5 flex items-baseline justify-between text-[12px] font-medium text-mist-400', className)}
    >
      <span>{children}</span>
      {hint && <span className="text-[11px] font-normal text-mist-600">{hint}</span>}
    </label>
  )
}

export function Input({ className, invalid, ...props }) {
  return (
    <input
      className={cn(baseControl, 'h-10', invalid && 'border-coral-400/50 focus:border-coral-400', className)}
      {...props}
    />
  )
}

export function Textarea({ className, rows = 3, ...props }) {
  return <textarea rows={rows} className={cn(baseControl, 'resize-none py-2.5 leading-relaxed', className)} {...props} />
}

export function Select({ className, children, ...props }) {
  return (
    <div className="relative">
      <select className={cn(baseControl, 'h-10 appearance-none pr-9', className)} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-mist-500"
      />
    </div>
  )
}

export function Field({ label, hint, error, children, className }) {
  const id = useId()
  return (
    <div className={className}>
      {label && (
        <Label htmlFor={id} hint={hint}>
          {label}
        </Label>
      )}
      {typeof children === 'function'
        ? children(id)
        : isValidElement(children)
          ? cloneElement(children, { id: children.props.id ?? id })
          : children}
      {error && <p className="mt-1.5 text-[12px] text-coral-400">{error}</p>}
    </div>
  )
}
