import { useAdminLang } from './adminLangContext'
import { PAGE_SIZES } from './listState'
import { headerSelectClass } from './ui'

const SEARCH_INPUT_CLASS =
  'rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-on-surface transition-colors duration-login-state-change ease-login-state-change focus:border-login-accent focus:outline-none focus:ring-1 focus:ring-login-accent'

const PAGER_BUTTON_BASE =
  'inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full border px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent disabled:cursor-not-allowed disabled:opacity-60'

const PAGER_BUTTON_CLASS =
  `${PAGER_BUTTON_BASE} border-login-outline-variant bg-login-surface text-login-on-surface hover:bg-login-surface-container-high`

const PAGER_ACTIVE_CLASS =
  `${PAGER_BUTTON_BASE} border-login-espresso bg-login-espresso text-login-ivory-cream hover:bg-login-roasted-umber`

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
      <label className="inline-flex items-center gap-login-gutter-xs">
        <span className="font-login-label text-login-label-lg text-login-on-surface-variant">
          {t('sortBy')}
        </span>
        <ListSelect label={t('sortBy')} value={sort} onChange={onSortChange}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </ListSelect>
      </label>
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

function pageItems(current, totalPages) {
  const pages = new Set([1, totalPages, current])
  if (current > 1) pages.add(current - 1)
  if (current < totalPages) pages.add(current + 1)
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b)
  const items = []
  let previous = 0
  for (const p of sorted) {
    if (previous && p - previous > 1) items.push('gap')
    items.push(p)
    previous = p
  }
  return items
}

export function Pagination({ page, totalPages, totalItems, size, onPageChange, onSizeChange }) {
  const { t } = useAdminLang()
  if (!totalItems || totalItems <= 0) return null
  const pages = Math.max(1, totalPages)
  const currentPage = Math.min(Math.max(page, 0), pages - 1)
  const from = currentPage * size + 1
  const to = Math.min((currentPage + 1) * size, totalItems)
  const items = pageItems(currentPage + 1, pages)

  function goTo(nextPage) {
    if (nextPage < 0 || nextPage >= pages || nextPage === currentPage) return
    onPageChange(nextPage)
  }

  return (
    <nav
      aria-label={t('pagination')}
      className="flex flex-col gap-login-gutter-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-login-gutter-sm">
        <span className="font-login-mono text-login-mono-sm text-login-on-surface-variant tabular-nums">
          {t('rangeOf', { from, to, total: totalItems })}
        </span>
        {onSizeChange && (
          <label className="inline-flex items-center gap-login-gutter-xs">
            <span className="font-login-label text-login-label-lg text-login-on-surface-variant">
              {t('pageSize')}
            </span>
            <ListSelect label={t('pageSize')} value={size} onChange={onSizeChange}>
              {PAGE_SIZES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </ListSelect>
          </label>
        )}
      </div>
      <div className="flex items-center justify-between gap-login-gutter-sm sm:justify-end">
        <button
          type="button"
          disabled={currentPage <= 0}
          onClick={() => goTo(currentPage - 1)}
          className={PAGER_BUTTON_CLASS}
        >
          <span className="material-symbols-outlined text-login-body-lg rtl:rotate-180" aria-hidden="true">
            chevron_left
          </span>
          <span>{t('previousPage')}</span>
        </button>
        <span className="font-login-mono text-login-mono-sm text-login-on-surface-variant tabular-nums sm:hidden">
          {t('pageOf', { page: currentPage + 1, total: pages })}
        </span>
        <div className="hidden items-center gap-login-gutter-xs sm:flex">
          {items.map((item, index) =>
            item === 'gap' ? (
              <span
                key={`gap-${index}`}
                aria-hidden="true"
                className="px-1 font-login-label text-login-label-lg text-login-on-surface-variant"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-label={t('goToPage', { page: item })}
                aria-current={item === currentPage + 1 ? 'page' : undefined}
                onClick={() => goTo(item - 1)}
                className={item === currentPage + 1 ? PAGER_ACTIVE_CLASS : PAGER_BUTTON_CLASS}
              >
                {item}
              </button>
            ),
          )}
        </div>
        <button
          type="button"
          disabled={currentPage + 1 >= pages}
          onClick={() => goTo(currentPage + 1)}
          className={PAGER_BUTTON_CLASS}
        >
          <span>{t('nextPage')}</span>
          <span className="material-symbols-outlined text-login-body-lg rtl:rotate-180" aria-hidden="true">
            chevron_right
          </span>
        </button>
      </div>
    </nav>
  )
}
