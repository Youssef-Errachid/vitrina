// Shared controls for the product wizard steps, styled with the Vitrina design tokens.
import { useAdminLang } from '../adminLangContext'
import { adminLangLabel } from '../i18n'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface'

const BASE_BUTTON =
  'inline-flex items-center justify-center gap-login-gutter-xs font-login-label text-login-label-lg transition-colors duration-login-state-change ease-login-state-change disabled:cursor-not-allowed disabled:opacity-50'

const BUTTON_VARIANTS = {
  primary: `rounded-login-full bg-login-primary px-login-gutter-md py-login-gutter-sm text-login-on-primary shadow-sm hover:bg-login-primary-container ${FOCUS_RING}`,
  outlined: `rounded-login-full border border-login-muted-taupe bg-login-surface px-login-gutter-md py-login-gutter-sm text-login-on-surface hover:bg-login-surface-container-high ${FOCUS_RING}`,
  icon: `h-9 w-9 shrink-0 rounded-login-md border border-login-outline-variant bg-login-surface text-login-on-surface hover:bg-login-surface-container-high ${FOCUS_RING}`,
  iconDanger: `h-9 w-9 shrink-0 rounded-login-md border border-login-outline-variant bg-login-surface text-login-on-surface hover:border-login-error/40 hover:bg-login-error/10 hover:text-login-error ${FOCUS_RING}`,
}

export const PRIMARY_PILL_CLASS = `${BASE_BUTTON} ${BUTTON_VARIANTS.primary}`
export const OUTLINED_PILL_CLASS = `${BASE_BUTTON} ${BUTTON_VARIANTS.outlined}`

export const CARD_CLASS =
  'rounded-login-lg border border-login-outline-variant bg-login-surface p-login-gutter-lg shadow-sm'

export const ERROR_CLASS =
  'rounded-login-md border border-login-error/30 bg-login-error/10 px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-error'

export const INPUT_CLASS =
  'w-full rounded-login-md border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-on-surface placeholder:text-login-warm-chestnut/60 transition-colors duration-login-state-change ease-login-state-change focus:border-login-accent focus:outline-none focus:ring-2 focus:ring-login-accent/30 disabled:cursor-not-allowed disabled:opacity-60'

export const SELECT_CLASS = `${INPUT_CLASS} login-select cursor-pointer pe-login-gutter-xl`

export function WizardButton({ variant = 'primary', className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`${BASE_BUTTON} ${BUTTON_VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-login-label text-login-label-lg text-login-on-surface">
        {label}
      </span>
      {children}
      {hint && (
        <span className="mt-1 block font-login-body text-login-body-md text-login-warm-chestnut">
          {hint}
        </span>
      )}
    </label>
  )
}

export function LangTabs({ langs, active, onChange }) {
  const { t } = useAdminLang()
  return (
    <div
      className="inline-flex flex-wrap items-center gap-0.5 self-start rounded-login-full border border-login-outline-variant bg-login-surface-container p-1"
      role="tablist"
    >
      {langs.map((l) => {
        const selected = active === l.code
        return (
          <button
            key={l.code}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(l.code)}
            className={`rounded-login-full px-login-gutter-md py-1 font-login-label text-login-label-sm transition-colors duration-login-state-change ease-login-state-change ${
              selected
                ? 'bg-login-surface text-login-on-surface shadow-sm'
                : 'text-login-on-surface-variant hover:text-login-on-surface'
            } ${FOCUS_RING}`}
          >
            {l.code.toUpperCase()} · {adminLangLabel(t, l.code)}
          </button>
        )
      })}
    </div>
  )
}

export function StatusBadge({ status }) {
  const { t } = useAdminLang()
  const published = status === 'PUBLISHED'
  return (
    <span
      className={`inline-flex items-center rounded-login-full border px-login-gutter-sm py-0.5 font-login-mono text-login-mono-sm ${
        published
          ? 'border-transparent bg-login-espresso text-login-ivory-cream'
          : 'border-login-muted-taupe bg-transparent text-login-warm-chestnut'
      }`}
    >
      {published ? t('published') : t('draft')}
    </span>
  )
}

export function UnsupportedNote({ templateName, what }) {
  const { t } = useAdminLang()
  return (
    <p className="rounded-login-md border-s-4 border-login-accent bg-login-warm-sand px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-espresso">
      {t('unsupportedNote', { template: templateName, what })}
    </p>
  )
}

export function InlineAlert({ children }) {
  return (
    <div
      role="status"
      className="flex items-center gap-login-gutter-xs rounded-login-md border-s-4 border-login-espresso bg-login-warm-sand px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-espresso"
    >
      {children}
    </div>
  )
}
