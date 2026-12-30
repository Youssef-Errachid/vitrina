// Small shared building blocks for the admin pages.
import { useAdminLang } from './adminLangContext'
import { adminLangLabel } from './i18n'

const BUTTON_STYLES = {
  primary: 'bg-slate-900 text-white hover:bg-slate-700',
  secondary: 'bg-white text-slate-900 ring-1 ring-slate-300 hover:bg-slate-50',
  danger: 'bg-white text-red-700 ring-1 ring-red-300 hover:bg-red-50',
  success: 'bg-green-600 text-white hover:bg-green-500',
}

export function Button({ variant = 'primary', className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium
        disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_STYLES[variant]} ${className}`}
      {...props}
    />
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}

export const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none'

export function ErrorMessage({
  error,
  className = 'rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800',
}) {
  if (!error) return null
  return (
    <p role="alert" className={className}>
      {error.message ?? String(error)}
    </p>
  )
}

export function Notice({ children }) {
  return <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{children}</p>
}

export function Loading() {
  const { t } = useAdminLang()
  return <p className="py-8 text-center text-sm text-slate-500">{t('loading')}</p>
}

export function PageHeader({ title, description, children, className = '' }) {
  return (
    <section
      className={`flex flex-col justify-between gap-login-gutter-md border-b border-login-outline-variant pb-login-gutter-md sm:flex-row sm:items-end ${className}`}
    >
      <div className="flex flex-col gap-login-gutter-xs">
        <h1 className="font-login-headline text-login-headline-lg text-login-on-surface">{title}</h1>
        {description && (
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            {description}
          </p>
        )}
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-login-gutter-md">{children}</div>
      )}
    </section>
  )
}

export const headerSelectClass =
  'login-select cursor-pointer rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm pe-login-gutter-xl font-login-label text-login-label-lg text-login-on-surface transition-colors duration-login-state-change ease-login-state-change focus:border-login-accent focus:outline-none focus:ring-1 focus:ring-login-accent'

export function Card({ className = '', children }) {
  return <div className={`rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</div>
}

export function LangTabs({ langs, active, onChange }) {
  const { t } = useAdminLang()
  return (
    <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
      {langs.map((l) => (
        <button
          key={l.code}
          type="button"
          role="tab"
          aria-selected={active === l.code}
          onClick={() => onChange(l.code)}
          className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
            active === l.code ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {l.code.toUpperCase()} · {adminLangLabel(t, l.code)}
        </button>
      ))}
    </div>
  )
}
