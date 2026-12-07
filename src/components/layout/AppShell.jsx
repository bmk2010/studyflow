import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Download, Smartphone } from 'lucide-react'
import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import BottomNav from './BottomNav.jsx'
import { cn } from '../../lib/utils.js'
import { APK_URL, shouldShowAndroidInstall } from '../../lib/install.js'

const STORAGE_KEY = 'studyflow:sidebar-collapsed'

export default function AppShell() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  const toggleCollapse = useCallback(() => {
    setCollapsed((current) => {
      const next = !current
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
      } catch {
        /* storage may be unavailable in private mode — layout still works */
      }
      return next
    })
  }, [])

  return (
    <div className="min-h-dvh">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div
        className={cn(
          'flex min-h-dvh flex-col transition-[padding] duration-300 ease-out',
          collapsed ? 'lg:pl-[78px]' : 'lg:pl-[260px]',
        )}
      >
        <Topbar onOpenMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-8 pt-5 sm:px-6 sm:pt-6 lg:px-8">
          <div key={pathname} className="animate-fade-up">
            <Outlet />
          </div>
        </main>
        <footer className="border-t border-line/[0.04] px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-8 lg:pb-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-mist-600">
              StudyFlow ? your study workspace.
            </p>
            {shouldShowAndroidInstall() && (
              <a
                href={APK_URL}
                download="StudyFlow.apk"
                className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-line/10 bg-line/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-mist-300 transition hover:border-line/20 hover:text-mist-100"
              >
                <Smartphone className="size-3.5" />
                Get Android app
                <Download className="size-3" />
              </a>
            )}
          </div>
        </footer>
      </div>
      <BottomNav onOpenMenu={() => setMobileOpen(true)} />
    </div>
  )
}
