import { cn } from '../../lib/utils.js'

export default function Badge({ children, color, className, dot, size = 'md' }) {
  const style = color
    ? {
        color,
        backgroundColor: `${color}16`,
        borderColor: `${color}33`,
      }
    : undefined

  return (
    <span
      style={style}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        color ? '' : 'border-line/[0.08] bg-line/[0.04] text-mist-400',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[11.5px]',
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full" style={{ backgroundColor: color || '#737A91' }} />}
      {children}
    </span>
  )
}

export function SubjectPill({ subject, className, size = 'md' }) {
  if (!subject) {
    return (
      <Badge className={className} size={size} dot color="#565D71">
        No subject
      </Badge>
    )
  }
  return (
    <Badge className={className} size={size} dot color={subject.color}>
      {subject.name}
    </Badge>
  )
}
