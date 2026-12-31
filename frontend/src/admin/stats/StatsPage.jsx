import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import { displayName } from '../../lib/langs'
import { useAdminLang } from '../adminLangContext'
import { Card, ErrorMessage, headerSelectClass, Loading, PageHeader } from '../ui'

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
  const [days, setDays] = useState(30)
  const to = new Date()
  const from = new Date(to)
  from.setUTCDate(to.getUTCDate() - (days - 1))
  const range = { from: isoDay(from), to: isoDay(to) }

  const stats = useQuery({
    queryKey: ['stats', range.from, range.to],
    queryFn: () => api(`/admin/stats?from=${range.from}&to=${range.to}`),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <PageHeader
        title={t('statsTitle')}
        description={t('statsDescription')}
        className="mb-6"
      >
        <select aria-label={t('period')} className={headerSelectClass} value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {PERIODS.map((p) => (
            <option key={p.days} value={p.days}>{t(p.key)}</option>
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

          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[32rem] text-start text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">{t('product')}</th>
                  <th className="px-4 py-3 text-end font-medium">{t('visits')}</th>
                  <th className="px-4 py-3 text-end font-medium">{t('orders')}</th>
                  <th className="px-4 py-3 text-end font-medium">{t('units')}</th>
                  <th className="px-4 py-3 text-end font-medium">{t('conversion')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.data.products.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">{t('noPublishedProducts')}</td></tr>
                )}
                {stats.data.products.map((p) => (
                  <tr key={p.productId}>
                    <td className="px-4 py-3">
                      <Link to={`/admin/products/${p.productId}`} className="font-medium text-slate-900 hover:underline">
                        {displayName(p.names, lang)}
                      </Link>
                      {p.status !== 'PUBLISHED' && <span className="ms-2 text-xs text-slate-500">({t('draftLower')})</span>}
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
          <p className="text-xs text-slate-500">
            {t('statsFootnote', { from: stats.data.from, to: stats.data.to })}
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
