import { Download, Smartphone, X } from 'lucide-react'
import { useState } from 'react'
import { APK_URL, shouldShowAndroidInstall } from '../../lib/install.js'
import { cn } from '../../lib/utils.js'

const DISMISS_KEY = 'studyflow:android-install-dismissed'

export default function InstallAppCard({ compact = false, className }) {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })

  if (dismissed || !shouldShowAndroidInstall()) return null

  const dismiss = () => {
    setDismissed(true)
    try {
      window.localStorage.setItem(DISMISS_KEY, '1')
    } catch {}
  }

  return (
    <div
      className={cn(
        'relative rounded-2xl border border-brand-500/20 bg-gradient-to-br from-brand-500/[0.12] to-transparent p-4',
        className,
      )}
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss install suggestion"
        className="absolute right-2 top-2 grid size-7 place-items-center rounded-lg text-mist-500 transition hover:bg-line/[0.06] hover:text-mist-200"
      >
        <X className="size-3.5" />
      </button>
      <div className="flex items-start gap-3 pr-6">
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-300">
          <Smartphone className="size-4.5" />
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-mist-100">Android ilovasini o‘rnating</p>
          <p className="mt-1 text-[12px] leading-relaxed text-mist-500">
            StudyFlow’ni telefonga o‘rnatsangiz, tezroq ochiladi va fokus bildirishnomalari qulayroq ishlaydi.
          </p>
          {!compact && (
            <p className="mt-2 text-[11px] leading-relaxed text-mist-600">
              APK yuklab oling. O‘rnatishda ruxsat so‘ralsa, brauzerga “noma’lum ilovalarni o‘rnatish”ga ruxsat bering.
            </p>
          )}
          <a
            href={APK_URL}
            download="StudyFlow.apk"
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-brand-400"
          >
            <Download className="size-3.5" />
            APK yuklab olish
          </a>
        </div>
      </div>
    </div>
  )
}
