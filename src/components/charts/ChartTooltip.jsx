import { formatDuration } from '../../lib/date.js'

/** Shared Recharts tooltip so every chart reads the same. */
export default function ChartTooltip({ active, payload, label, labelFormatter, valueSuffix = 'study', formatter }) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-xl border border-line/10 bg-ink-800/95 px-3 py-2 shadow-xl shadow-black/50 backdrop-blur-xl">
      {label !== undefined && label !== null && (
        <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-mist-500">
          {labelFormatter ? labelFormatter(label) : label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={`${entry.name}-${entry.dataKey}`} className="flex items-center gap-2 text-[12.5px]">
            <span className="size-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
            <span className="text-mist-400">{entry.name}</span>
            <span className="ml-auto pl-3 font-medium text-mist-100">
              {formatter ? formatter(entry.value, entry) : `${formatDuration(entry.value)} ${valueSuffix}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
