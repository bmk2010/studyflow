import { cn } from '../../lib/utils.js'

export default function ProgressBar({ value = 0, className, barClassName, color, height = 'h-2' }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-line/[0.06]', height, className)}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-700 ease-out', barClassName)}
        style={{
          width: `${clamped}%`,
          background: color || 'linear-gradient(90deg, #7C6CFF, #45E0B0)',
        }}
      />
    </div>
  )
}
