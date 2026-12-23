import { ArrowRight } from 'lucide-react'

const BASE =
  'inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full px-login-gutter-lg py-login-gutter-sm font-login-label text-login-label-lg transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent disabled:cursor-not-allowed disabled:opacity-50'

const VARIANTS = {
  primary: 'bg-login-ivory-cream text-login-espresso hover:bg-login-warm-sand',
  secondary: 'border border-login-warm-chestnut text-login-ivory-cream hover:bg-login-roasted-umber',
  outlined:
    'border border-login-outline bg-login-surface text-login-on-surface hover:bg-login-surface-container-high',
}

export default function PillLink({
  to,
  href,
  variant = 'primary',
  arrow = false,
  magnetic = false,
  className = '',
  children,
  ...props
}) {
  const classes = `${BASE} ${VARIANTS[variant]} ${className}`
  const content = (
    <>
      <span>{children}</span>
      {arrow && <ArrowRight size={16} aria-hidden="true" className="rtl:-scale-x-100" />}
    </>
  )

  return (
    <a
      href={href ?? to}
      className={classes}
      data-magnetic={magnetic ? '' : undefined}
      {...props}
    >
      {content}
    </a>
  )
}
