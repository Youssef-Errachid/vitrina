// Small shared building blocks for the admin pages.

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
  return <p className="py-8 text-center text-sm text-slate-500">Loading…</p>
}

export function PageHeader({ title, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

export function Card({ className = '', children }) {
  return <div className={`rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</div>
}

export function LangTabs({ langs, active, onChange }) {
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
          {l.code.toUpperCase()} · {l.label}
        </button>
      ))}
    </div>
  )
}
