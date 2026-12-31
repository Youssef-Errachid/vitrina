import { useAdminLang } from './adminLangContext'
import { headerSelectClass } from './ui'

const SEARCH_INPUT_CLASS =
  'rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-on-surface transition-colors duration-login-state-change ease-login-state-change focus:border-login-accent focus:outline-none focus:ring-1 focus:ring-login-accent'

const PAGER_BUTTON_CLASS =
  'inline-flex items-center justify-center rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent disabled:cursor-not-allowed disabled:opacity-60'

export function ListSearch({ value, onChange, label, placeholder, className = '' }) {
  return (
    <input
      type="search"
      aria-label={label}
      placeholder={placeholder}
      className={`${SEARCH_INPUT_CLASS} min-w-56 ${className}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

export function ListSelect({ label, value, onChange, children }) {
  return (
    <select
      aria-label={label}
      className={headerSelectClass}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {children}
    </select>
  )
}

export function SortControls({ sort, dir, onSortChange, onToggleDir, options }) {
  const { t } = useAdminLang()
  const directionLabel = dir === 'asc' ? t('ascending') : t('descending')
  return (
    <div className="flex flex-wrap items-center gap-login-gutter-xs">
      <ListSelect label={t('sortBy')} value={sort} onChange={onSortChange}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </ListSelect>
      <button
        type="button"
        aria-label={`${t('sortDirection')}: ${directionLabel}`}
        title={`${t('sortDirection')}: ${directionLabel}`}
        onClick={onToggleDir}
        className="inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
      >
        <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
          {dir === 'asc' ? 'arrow_upward' : 'arrow_downward'}
        </span>
        <span>{directionLabel}</span>
      </button>
    </div>
  )
}

export function Pagination({ page, totalPages, onPageChange }) {
  const { t } = useAdminLang()
  if (totalPages <= 1) return null
  return (
    <nav aria-label={t('pagination')} className="flex flex-wrap items-center justify-between gap-login-gutter-sm">
      <button
        type="button"
        disabled={page <= 0}
        onClick={() => onPageChange(page - 1)}
        className={PAGER_BUTTON_CLASS}
      >
        {t('previousPage')}
      </button>
      <span className="font-login-mono text-login-mono-sm text-login-on-surface-variant tabular-nums">
        {t('pageOf', { page: page + 1, total: totalPages })}
      </span>
      <button
        type="button"
        disabled={page + 1 >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className={PAGER_BUTTON_CLASS}
      >
        {t('nextPage')}
      </button>
    </nav>
  )
}
