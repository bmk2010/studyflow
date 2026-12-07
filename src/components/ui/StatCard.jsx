import { cn } from '../../lib/utils.js'
import Card from './Card.jsx'

export default function StatCard({ icon: Icon, label, value, suffix, hint, accent = '#7C6CFF', className, children }) {
  return (
    <Card className={cn('group overflow-hidden p-4.5 transition-colors duration-300 hover:border-line/[0.12]', className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-mist-500">{label}</span>
        {Icon && (
          <span
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-line/[0.06]"
            style={{ background: `${accent}14`, color: accent }}
          >
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-sans text-[26px] font-semibold leading-none tracking-tight text-mist-100">{value}</span>
        {suffix && <span className="text-[13px] font-medium text-mist-500">{suffix}</span>}
      </div>
      {hint && <p className="mt-2 text-[12px] leading-snug text-mist-500">{hint}</p>}
      {children}
    </Card>
  )
}
