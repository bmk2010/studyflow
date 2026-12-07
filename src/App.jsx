import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import AppShell from './components/layout/AppShell.jsx'
import { useData } from './context/DataContext.jsx'
import Button from './components/ui/Button.jsx'

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const FocusTimer = lazy(() => import('./pages/FocusTimer.jsx'))
const Tasks = lazy(() => import('./pages/Tasks.jsx'))
const Subjects = lazy(() => import('./pages/Subjects.jsx'))
const Analytics = lazy(() => import('./pages/Analytics.jsx'))
const Goals = lazy(() => import('./pages/Goals.jsx'))
const Achievements = lazy(() => import('./pages/Achievements.jsx'))
const Settings = lazy(() => import('./pages/Settings.jsx'))

function Splash({ error }) {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="flex flex-col items-center text-center">
        <div className="grid size-14 place-items-center overflow-hidden rounded-2xl shadow-[0_20px_60px_-20px_rgba(124,108,255,0.65)]">
          {error ? (
            <div className="grid size-full place-items-center bg-coral-400/20">
              <AlertTriangle className="size-6 text-coral-400" />
            </div>
          ) : (
            <img src="./logo-with-bg.png" alt="StudyFlow" className="size-full object-cover" />
          )}
        </div>
        <p className="mt-5 text-lg font-semibold tracking-tight text-mist-100">StudyFlow</p>
        {error ? (
          <>
            <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-mist-500">
              {error} Your browser may be blocking local storage for this page.
            </p>
            <Button className="mt-5" onClick={() => window.location.reload()}>
              Try again
            </Button>
          </>
        ) : (
          <div className="mt-4 flex items-center gap-2 text-[12.5px] text-mist-500">
            <span className="size-3.5 animate-spin rounded-full border-2 border-line/15 border-t-brand-400" />
            Loading your workspace…
          </div>
        )}
      </div>
    </div>
  )
}

function RouteLoader() {
  return (
    <div className="grid min-h-[40vh] place-items-center">
      <div className="flex items-center gap-2 text-[13px] text-mist-500">
        <span className="size-3.5 animate-spin rounded-full border-2 border-line/15 border-t-brand-400" />
        Loading…
      </div>
    </div>
  )
}

export default function App() {
  const { loading, error } = useData()

  if (loading || error) return <Splash error={error} />

  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="timer" element={<FocusTimer />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="subjects" element={<Subjects />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="goals" element={<Goals />} />
          <Route path="achievements" element={<Achievements />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Dashboard />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
