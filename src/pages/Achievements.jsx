import { useMemo, useState } from 'react'
import {
  Brain,
  CalendarCheck,
  Clock,
  Flame,
  Library,
  ListChecks,
  Lock,
  Mountain,
  Sparkles,
  Sunrise,
  Target,
  Timer,
  Trophy,
  Waves,
  Zap,
} from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card from '../components/ui/Card.jsx'
import ProgressRing from '../components/ui/ProgressRing.jsx'
import ProgressBar from '../components/ui/ProgressBar.jsx'
import SegmentedControl from '../components/ui/SegmentedControl.jsx'
import { evaluateAchievements } from '../lib/achievements.js'
import { cn } from '../lib/utils.js'

const ICONS = {
  Sparkles,
  Clock,
  Brain,
  Trophy,
  Flame,
  Zap,
  Mountain,
  ListChecks,
  Library,
  Target,
  CalendarCheck,
  Waves,
  Timer,
  Sunrise,
}

const TIERS = {
  bronze: { label: 'Bronze', color: '#D08A5A' },
  silver: { label: 'Silver', color: '#B9C0D4' },
  gold: { label: 'Gold', color: '#FFC061' },
}

export default function Achievements() {
  const { stats } = useData()
  const [filter, setFilter] = useState('all')

  const achievements = useMemo(() => evaluateAchievements(stats), [stats])
  const unlocked = achievements.filter((item) => item.unlocked)
  const locked = achievements.filter((item) => !item.unlocked)
  const percent = Math.round((unlocked.length / achievements.length) * 100)

  const nextUp = useMemo(
    () =>
      [...locked].sort((a, b) => {
        const aGap = a.target - a.value
        const bGap = b.target - b.value
        return aGap - bGap
      })[0],
    [locked],
  )

  const visible = filter === 'unlocked' ? unlocked : filter === 'locked' ? locked : achievements

  return (
    <div className="space-y-5">
      <PageHeader
        title="Achievements"
        description="Milestones that unlock automatically as you study."
        actions={
          <div className="max-w-full overflow-x-auto pb-0.5">
            <SegmentedControl
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: `All (${achievements.length})` },
                { value: 'unlocked', label: `Unlocked (${unlocked.length})` },
                { value: 'locked', label: `Locked (${locked.length})` },
              ]}
            />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1" glow="radial-gradient(circle, rgba(255,192,97,0.35), transparent 70%)">
          <div className="flex flex-col items-center py-3 text-center">
            <ProgressRing
              value={percent}
              size={156}
              strokeWidth={10}
              colors={['#FFC061', '#FF7A8A']}
              gradientId="achievement-ring"
            >
              <div>
                <p className="text-[24px] font-semibold leading-none text-mist-100">
                  {unlocked.length}
                  <span className="text-[15px] font-medium text-mist-600">/{achievements.length}</span>
                </p>
                <p className="mt-1 text-[10.5px] uppercase tracking-wider text-mist-600">Unlocked</p>
              </div>
            </ProgressRing>
            <p className="mt-4 text-[13.5px] font-medium text-mist-200">
              {percent === 100 ? 'Every achievement unlocked. Legendary.' : `${percent}% of all milestones`}
            </p>
            <p className="mt-1 text-[11.5px] text-mist-500">
              {unlocked.length} unlocked · {locked.length} to go
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="flex items-center gap-2">
            <Target className="size-4 text-brand-300" />
            <h2 className="text-[15px] font-semibold text-mist-100">Next milestone</h2>
          </div>
          {nextUp ? (
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-line/[0.08] bg-line/[0.03]">
                {(() => {
                  const Icon = ICONS[nextUp.icon] ?? Trophy
                  return <Icon className="size-6 text-brand-300" />
                })()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[14px] font-semibold text-mist-100">{nextUp.title}</p>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                    style={{ background: `${TIERS[nextUp.tier].color}18`, color: TIERS[nextUp.tier].color }}
                  >
                    {TIERS[nextUp.tier].label}
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] text-mist-500">{nextUp.description}</p>
                <ProgressBar value={nextUp.percent} className="mt-3" height="h-1.5" />
                <div className="mt-2 flex items-center justify-between text-[11px] text-mist-600">
                  <span>{nextUp.progressLabel}</span>
                  <span>{nextUp.percent}%</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-mint-500/20 bg-mint-500/[0.06] p-4">
              <p className="text-[13.5px] font-medium text-mist-100">All achievements unlocked</p>
              <p className="mt-1 text-[12.5px] text-mist-500">You have completed every milestone StudyFlow tracks.</p>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line/[0.06] pt-4 sm:grid-cols-4">
            {[
              { label: 'Sessions', value: stats.totalSessions },
              { label: 'Total time', value: `${Math.round(stats.totalMinutes / 60)}h` },
              { label: 'Streak', value: `${stats.streak}d` },
              { label: 'Tasks done', value: stats.completedTasks },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-[10.5px] font-medium uppercase tracking-wider text-mist-600">{item.label}</p>
                <p className="mt-1 font-mono text-[14px] font-medium text-mist-100">{item.value}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {visible.length === 0 ? (
        <Card className="py-12 text-center">
          <Lock className="mx-auto size-5 text-mist-600" />
          <p className="mt-3 text-[13.5px] font-medium text-mist-200">
            {filter === 'unlocked' ? 'No achievements unlocked yet' : 'Everything is unlocked'}
          </p>
          <p className="mt-1 text-[12px] text-mist-500">
            {filter === 'unlocked'
              ? 'Complete a session to unlock your first milestone.'
              : 'You have unlocked every achievement — impressive.'}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((achievement) => {
            const Icon = ICONS[achievement.icon] ?? Trophy
            const tier = TIERS[achievement.tier]
            return (
              <Card
                key={achievement.id}
                className={cn(
                  'relative overflow-hidden p-4.5 transition-all duration-300',
                  achievement.unlocked
                    ? 'border-line/[0.1] bg-gradient-to-br from-line/[0.055] to-line/[0.015] hover:border-line/[0.16]'
                    : 'opacity-80 hover:opacity-100',
                )}
              >
                {achievement.unlocked && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-10 -top-12 size-32 rounded-full opacity-25 blur-2xl"
                    style={{ background: tier.color }}
                  />
                )}
                <div className="relative flex items-start gap-3">
                  <div
                    className={cn(
                      'grid size-11 shrink-0 place-items-center rounded-xl border',
                      achievement.unlocked ? 'border-line/[0.12]' : 'border-line/[0.06] bg-line/[0.02]',
                    )}
                    style={
                      achievement.unlocked
                        ? { background: `${tier.color}18`, color: tier.color }
                        : { color: '#565D71' }
                    }
                  >
                    {achievement.unlocked ? <Icon className="size-5" /> : <Lock className="size-4.5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn('text-[13.5px] font-semibold', achievement.unlocked ? 'text-mist-100' : 'text-mist-300')}>
                        {achievement.title}
                      </p>
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                        style={{ background: `${tier.color}14`, color: `${tier.color}CC` }}
                      >
                        {tier.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed text-mist-500">{achievement.description}</p>
                  </div>
                </div>
                <div className="relative mt-3.5">
                  <ProgressBar
                    value={achievement.percent}
                    height="h-1.5"
                    color={achievement.unlocked ? `linear-gradient(90deg, ${tier.color}, ${tier.color}88)` : undefined}
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-mist-600">
                    <span>{achievement.progressLabel}</span>
                    <span>{achievement.unlocked ? 'Unlocked' : `${achievement.percent}%`}</span>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
