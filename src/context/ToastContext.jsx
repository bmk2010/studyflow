import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '../lib/utils.js'

const ToastContext = createContext(null)

const ICONS = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
}

const ACCENTS = {
  success: 'text-mint-400',
  error: 'text-coral-400',
  info: 'text-brand-300',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const toast = useCallback(
    (message, options = {}) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      const type = options.type || 'success'
      setToasts((current) => [...current.slice(-3), { id, message, type, title: options.title }])
      window.setTimeout(() => dismiss(id), options.duration ?? 3600)
      return id
    },
    [dismiss],
  )

  const value = useMemo(
    () => ({
      toast,
      success: (message, options) => toast(message, { ...options, type: 'success' }),
      error: (message, options) => toast(message, { ...options, type: 'error' }),
      info: (message, options) => toast(message, { ...options, type: 'info' }),
    }),
    [toast],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-[120] flex flex-col items-center gap-2 px-4 sm:bottom-auto sm:top-5 sm:items-end">
          {toasts.map((item) => {
            const Icon = ICONS[item.type] ?? Info
            return (
              <div
                key={item.id}
                role="status"
                className="animate-scale-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-line/10 bg-ink-800/95 p-3.5 shadow-2xl shadow-black/50 backdrop-blur-xl"
              >
                <Icon className={cn('mt-0.5 size-4.5 shrink-0', ACCENTS[item.type])} />
                <div className="min-w-0 flex-1">
                  {item.title && <p className="text-sm font-semibold text-mist-100">{item.title}</p>}
                  <p className="text-sm leading-relaxed text-mist-300">{item.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="rounded-lg p-1 text-mist-500 transition hover:bg-line/5 hover:text-mist-200"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
