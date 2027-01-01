import { useRef } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import { displayName } from '../../lib/langs'
import { useAdminLang } from '../adminLangContext'
import { Pagination } from '../listControls'
import { useAdminListState, useClampPage, useScrollToTopOnPageChange } from '../listState'
import { Card, ErrorMessage, headerSelectClass, Loading, PageHeader } from '../ui'
import { useTabVisible } from '../useTabVisible'

const PERIODS = [
  { days: 7, key: 'last7Days' },
  { days: 30, key: 'last30Days' },
  { days: 90, key: 'last90Days' },
]

// YYYY-MM-DD in UTC, matching the backend's UTC statistics days.
function isoDay(date) {
  return date.toLocaleDateString('en-CA', { timeZone: 'UTC' })
}

function percent(rate) {
  return rate == null ? '—' : `${(rate * 100).toFixed(1)}%`
}

export default function StatsPage() {
  const { lang, t } = useAdminLang()
  const visible = useTabVisible()
  const list = useAdminListState({
    defaultSort: 'visits',
    defaultDir: 'desc',
    filters: { days: '30' },
  })
  const { page, setPage, size, setSize, sort, dir, setSort, toggleDir, filters, setFilter } = list
  const listTopRef = useRef(null)
  const parsedDays = Number.parseInt(filters.days, 10)
  const days = PERIODS.some((p) => p.days === parsedDays) ? parsedDays : 30
  const to = new Date()
  const from = new Date(to)
  from.setUTCDate(to.getUTCDate() - (days - 1))
  const range = { from: isoDay(from), to: isoDay(to) }

  const stats = useQuery({
    queryKey: ['stats', { from: range.from, to: range.to, lang, sort, dir, page, size }],
    queryFn: () => {
      const query = new URLSearchParams({
        from: range.from,
        to: range.to,
        lang,
        sort,
        dir,
        page: String(page),
        size: String(size),
      })
      return api(`/admin/stats?${query.toString()}`)
    },
    placeholderData: keepPreviousData,
    refetchInterval: visible ? 30_000 : false,
    refetchOnWindowFocus: true,
  })

  useClampPage(stats, page, setPage)
  useScrollToTopOnPageChange(page, listTopRef)

  const products = stats.data?.products
  const items = products?.items ?? []

  function handleSort(field) {
    if (sort === field) toggleDir()
    else setSort(field)
  }

  return (
    <>
      <PageHeader title={t('statsTitle')} description={t('statsDescription')} className="mb-6">
        {products?.totalItems !== undefined && (
          <span className="font-login-mono text-login-mono-sm text-login-warm-chestnut tabular-nums">
            {t('productCount', { count: products.totalItems })}
          </span>
        )}
        <select
          aria-label={t('period')}
          className={headerSelectClass}
          value={days}
          onChange={(e) => setFilter('days', e.target.value)}
        >
          {PERIODS.map((p) => (
            <option key={p.days} value={p.days}>
              {t(p.key)}
            </option>
          ))}
        </select>
      </PageHeader>

      <ErrorMessage error={stats.error} />
      {stats.isPending ? (
        <Loading />
      ) : stats.data && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-3">
            <Total label={t('visits')} value={stats.data.visits} />
            <Total label={t('orders')} value={stats.data.orders} />
            <Total label={t('conversion')} value={percent(stats.data.conversionRate)} />
          </div>

          <div ref={listTopRef} className="scroll-mt-28">
            <Card className="overflow-x-auto p-0">
              <table className="w-full min-w-[32rem] text-start text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <SortableHeader field="name" label={t('product')} align="start" sort={sort} dir={dir} onSort={handleSort} />
                    <SortableHeader field="visits" label={t('visits')} sort={sort} dir={dir} onSort={handleSort} />
                    <SortableHeader field="orders" label={t('orders')} sort={sort} dir={dir} onSort={handleSort} />
                    <SortableHeader field="units" label={t('units')} sort={sort} dir={dir} onSort={handleSort} />
                    <SortableHeader field="conversionRate" label={t('conversion')} sort={sort} dir={dir} onSort={handleSort} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                        {t('noPublishedProducts')}
                      </td>
                    </tr>
                  )}
                  {items.map((p) => (
                    <tr key={p.productId}>
                      <td className="px-4 py-3">
                        <Link
                          to={`/admin/products/${p.productId}`}
                          className="font-medium text-slate-900 hover:underline"
                        >
                          {displayName(p.names, lang)}
                        </Link>
                        {p.status !== 'PUBLISHED' && (
                          <span className="ms-2 text-xs text-slate-500">({t('draftLower')})</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-end tabular-nums">{p.visits}</td>
                      <td className="px-4 py-3 text-end tabular-nums">{p.orders}</td>
                      <td className="px-4 py-3 text-end tabular-nums">{p.units}</td>
                      <td className="px-4 py-3 text-end tabular-nums">{percent(p.conversionRate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
          {items.length > 0 && (
            <Pagination
              page={page}
              totalPages={products?.totalPages ?? 0}
              totalItems={products?.totalItems ?? 0}
              size={size}
              onPageChange={setPage}
              onSizeChange={setSize}
            />
          )}
          <p className="text-xs text-slate-500">
            {t('statsFootnote', {
              from: <bdi key="from" dir="ltr">{stats.data.from}</bdi>,
              to: <bdi key="to" dir="ltr">{stats.data.to}</bdi>,
            })}
          </p>
        </div>
      )}
    </>
  )
}

function Total({ label, value }) {
  return (
    <Card>
      <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
    </Card>
  )
}

function SortableHeader({ field, label, align = 'end', sort, dir, onSort }) {
  const active = sort === field
  return (
    <th
      scope="col"
      aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={`px-4 py-3 font-medium ${align === 'start' ? 'text-start' : 'text-end'}`}
    >
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex cursor-pointer items-center gap-1 rounded-sm transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
      >
        <span>{label}</span>
        {active && (
          <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
            {dir === 'asc' ? 'arrow_upward' : 'arrow_downward'}
          </span>
        )}
      </button>
    </th>
  )
}
