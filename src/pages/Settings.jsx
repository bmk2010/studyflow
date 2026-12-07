import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Database,
  Download,
  HardDriveDownload,
  Monitor,
  Moon,
  Save,
  SlidersHorizontal,
  Sun,
  Timer,
  Trash2,
  Upload,
} from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Card, { CardHeader } from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import SegmentedControl from '../components/ui/SegmentedControl.jsx'
import { Field, Input } from '../components/ui/Field.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import { cn } from '../lib/utils.js'
import { APK_URL, shouldShowAndroidInstall } from '../lib/install.js'
import { toDayKey } from '../lib/date.js'

function Toggle({ checked, onChange, label, description }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-line/[0.06] bg-line/[0.02] p-3.5">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-mist-100">{label}</p>
        {description && <p className="mt-0.5 text-[11.5px] leading-relaxed text-mist-500">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-5.5 w-10 shrink-0 rounded-full border transition-colors duration-200',
          checked ? 'border-brand-400/60 bg-brand-500' : 'border-line/10 bg-line/[0.08]',
        )}
      >
        <span
          className={cn(
            'absolute top-1/2 size-4 -translate-y-1/2 rounded-full bg-white shadow transition-all duration-200',
            checked ? 'left-[calc(100%-1.125rem)]' : 'left-0.5',
          )}
        />
      </button>
    </div>
  )
}

export default function Settings() {
  const { settings, sessions, tasks, subjects, goals, updateSettings, importData, resetAll } = useData()
  const toast = useToast()
  const { preference, setPreference } = useTheme()
  const fileRef = useRef(null)
  const [draft, setDraft] = useState(settings)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [importing, setImporting] = useState(false)

  useEffect(() => {
    setDraft(settings)
  }, [settings])

  const dirty = JSON.stringify(draft) !== JSON.stringify(settings)
  const setField = (key, value) => setDraft((current) => ({ ...current, [key]: value }))

  const handleSave = async (event) => {
    event.preventDefault()
    const numericFields = [
      ['dailyGoalMinutes', 1, 100000],
      ['weeklyGoalMinutes', 1, 100000],
      ['monthlyGoalMinutes', 1, 100000],
      ['pomodoroFocus', 1, 180],
      ['pomodoroBreak', 1, 90],
      ['pomodoroLongBreak', 1, 120],
      ['longBreakInterval', 2, 10],
    ]
    const next = { ...draft }
    for (const [key, min, max] of numericFields) {
      const value = Number(next[key])
      if (!Number.isFinite(value) || value < min || value > max) {
        setError(`Check the ${key.replace(/([A-Z])/g, ' $1').toLowerCase()} value - it must be between ${min} and ${max}.`)
        return
      }
      next[key] = Math.round(value)
    }
    setError('')
    setSaving(true)
    try {
      await updateSettings(next)
      toast.success('Settings saved')
    } catch (err) {
      toast.error(err?.message || 'Could not save your settings.')
    } finally {
      setSaving(false)
    }
  }

  const handleExport = () => {
    try {
      const payload = {
        app: 'studyflow',
        version: 1,
        exportedAt: new Date().toISOString(),
        sessions,
        tasks,
        subjects,
        goals,
        settings,
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `studyflow-backup-${toDayKey()}.json`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
      toast.success('Backup downloaded')
    } catch (err) {
      toast.error(err?.message || 'Export failed.')
    }
  }

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImporting(true)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.sessions) || !Array.isArray(parsed.tasks)) {
        throw new Error('That file does not look like a StudyFlow backup.')
      }
      await importData(parsed)
      toast.success('Backup restored - your data has been replaced.', { title: 'Import complete' })
    } catch (err) {
      toast.error(err?.message || 'Could not import that file.')
    } finally {
      setImporting(false)
    }
  }

  const handleClear = async () => {
    await resetAll()
    toast.success('All data cleared', { title: 'Fresh start' })
    window.setTimeout(() => window.location.reload(), 600)
  }

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Tune StudyFlow to match how you study."
        actions={
          <Button onClick={handleSave} disabled={!dirty || saving}>
            <Save className="size-4" />
            {saving ? 'Saving...' : dirty ? 'Save changes' : 'Saved'}
          </Button>
        }
      />

      <div className="mb-5">
        <Card>
          <CardHeader title="Appearance" subtitle="Pick a theme, or follow your device setting" icon={Sun} />
          <SegmentedControl
            value={preference}
            onChange={setPreference}
            options={[
              { value: 'light', label: 'Light', icon: Sun },
              { value: 'dark', label: 'Dark', icon: Moon },
              { value: 'system', label: 'System', icon: Monitor },
            ]}
            className="w-full sm:w-auto"
          />
        </Card>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        <Card>
          <CardHeader title="Study goals" subtitle="These targets power your dashboard and analytics" icon={SlidersHorizontal} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Daily goal" hint="minutes">
              <Input
                type="number"
                min={1}
                value={draft.dailyGoalMinutes}
                onChange={(event) => setField('dailyGoalMinutes', event.target.value)}
              />
            </Field>
            <Field label="Weekly goal" hint="minutes">
              <Input
                type="number"
                min={1}
                value={draft.weeklyGoalMinutes}
                onChange={(event) => setField('weeklyGoalMinutes', event.target.value)}
              />
            </Field>
            <Field label="Monthly goal" hint="minutes">
              <Input
                type="number"
                min={1}
                value={draft.monthlyGoalMinutes}
                onChange={(event) => setField('monthlyGoalMinutes', event.target.value)}
              />
            </Field>
          </div>
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-coral-400/25 bg-coral-400/10 p-3">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-coral-400" />
              <p className="text-[12px] leading-relaxed text-coral-400">{error}</p>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Pomodoro" subtitle="Focus and break lengths in minutes" icon={Timer} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Focus" hint="min">
              <Input
                type="number"
                min={1}
                max={180}
                value={draft.pomodoroFocus}
                onChange={(event) => setField('pomodoroFocus', event.target.value)}
              />
            </Field>
            <Field label="Short break" hint="min">
              <Input
                type="number"
                min={1}
                max={90}
                value={draft.pomodoroBreak}
                onChange={(event) => setField('pomodoroBreak', event.target.value)}
              />
            </Field>
            <Field label="Long break" hint="min">
              <Input
                type="number"
                min={1}
                max={120}
                value={draft.pomodoroLongBreak}
                onChange={(event) => setField('pomodoroLongBreak', event.target.value)}
              />
            </Field>
            <Field label="Rounds before long break" hint="rounds">
              <Input
                type="number"
                min={2}
                max={10}
                value={draft.longBreakInterval}
                onChange={(event) => setField('longBreakInterval', event.target.value)}
              />
            </Field>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Toggle
              checked={Boolean(draft.autoStartNext)}
              onChange={(value) => setField('autoStartNext', value)}
              label="Auto-start next phase"
              description="Breaks and focus rounds begin automatically when the previous one ends."
            />
            <Toggle
              checked={Boolean(draft.soundEnabled)}
              onChange={(value) => setField('soundEnabled', value)}
              label="Completion chime"
              description="Play a short tone when a timer phase finishes."
            />
          </div>
        </Card>
      </form>

      <div className="mt-5 space-y-5">
        <Card>
          <CardHeader
            title="Your data"
            subtitle="Saved on this device and synced to your cloud workspace when available"
            icon={Database}
          />
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Sessions', value: sessions.length },
              { label: 'Tasks', value: tasks.length },
              { label: 'Subjects', value: subjects.length },
              { label: 'Goals', value: goals.length },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-line/[0.06] bg-line/[0.02] p-3">
                <p className="text-[10.5px] font-medium uppercase tracking-wider text-mist-600">{item.label}</p>
                <p className="mt-1 font-mono text-[15px] font-medium text-mist-100">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleExport}>
              <Download className="size-4" />
              Export backup
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={importing}>
              <Upload className="size-4" />
              {importing ? 'Importing…' : 'Import backup'}
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImportFile} />
            <Button variant="danger" onClick={() => setConfirmClear(true)}>
              <Trash2 className="size-4" />
              Clear all data
            </Button>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-mist-600">
            <HardDriveDownload className="size-3.5" />
            Importing a backup replaces all current sessions, tasks, subjects and goals.
          </p>
        </Card>

        {shouldShowAndroidInstall() && (
          <Card>
            <CardHeader title="Android app" subtitle="Install StudyFlow on your phone" icon={HardDriveDownload} />
            <div className="space-y-3">
              <p className="text-[12.5px] leading-relaxed text-mist-500">
                Download the APK to install StudyFlow on Android. This gives you faster access and native focus notifications.
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={APK_URL}
                  download="StudyFlow.apk"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-500 px-4 text-[13px] font-semibold text-white transition hover:bg-brand-400"
                >
                  <Download className="size-4" />
                  Download APK
                </a>
              </div>
              <p className="text-[11.5px] leading-relaxed text-mist-600">
                Android may ask to allow installs from your browser. To update later, install the newer APK again.
              </p>
            </div>
          </Card>
        )}

        <Card>
          <CardHeader title="About StudyFlow" subtitle="A local-first study workspace" icon={Save} />
          <div className="space-y-2.5 text-[12.5px] text-mist-500">
            <p>
              StudyFlow keeps your focus timer, tasks and analytics on this device using IndexedDB. When Supabase is configured, your anonymous workspace also syncs to the cloud. Export a backup before clearing browser data.
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-[11.5px] text-mist-600">
              <span>Version 1.0.0</span>
              <span>React + Vite</span>
              <span>Tailwind CSS</span>
              <span>Recharts</span>
              <span>Lucide</span>
              <span>IndexedDB</span>
            </div>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={handleClear}
        title="Clear all data?"
        description="Every session, task, subject, goal and setting will be permanently deleted from this browser. Export a backup first if you want to keep a copy."
        confirmLabel="Delete everything"
      />
    </div>
  )
}
