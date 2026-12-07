import { cn } from '../../lib/utils.js'

const VARIANTS = {
  primary:
    'bg-brand-500 text-white hover:bg-brand-400 active:bg-brand-600 shadow-[0_10px_30px_-14px_rgba(124,108,255,0.9)]',
  secondary:
    'bg-line/[0.06] text-mist-100 border border-line/10 hover:bg-line/[0.1] hover:border-line/[0.16]',
  ghost: 'text-mist-400 hover:bg-line/[0.06] hover:text-mist-100',
  outline: 'border border-line/12 text-mist-200 hover:border-line/25 hover:text-mist-100',
  danger: 'bg-coral-400/10 text-coral-400 border border-coral-400/25 hover:bg-coral-400/20',
  success: 'bg-mint-500/12 text-mint-400 border border-mint-500/25 hover:bg-mint-500/20',
}

const SIZES = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-[15px] gap-2.5 rounded-xl',
  icon: 'size-9 rounded-xl',
  'icon-sm': 'size-7 rounded-lg',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  disabled,
  fullWidth,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex select-none items-center justify-center font-medium transition-all duration-200',
        'disabled:pointer-events-none disabled:opacity-45',
        'active:scale-[0.98]',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
