import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { api, apiDownload } from '../../lib/api'
import { useAdminLang } from '../adminLangContext'
import { statusLabel } from '../i18n'
import { ErrorMessage, headerSelectClass, PageHeader } from '../ui'
import OrderCard from './OrderCard'
import { ORDER_STATUSES } from './orderStatus'

const PAGE_SIZE = 20

const HEADER_INPUT_CLASS =
  'rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-on-surface transition-colors duration-login-state-change ease-login-state-change focus:border-login-accent focus:outline-none focus:ring-1 focus:ring-login-accent'

function useTabVisible() {
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible')
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
  return visible
}

export default function OrdersPage() {
  const { t } = useAdminLang()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const q = params.get('q') ?? ''
  const rawPage = Number.parseInt(params.get('page') ?? '0', 10)
  const page = Number.isFinite(rawPage) && rawPage >= 0 ? rawPage : 0
  const [search, setSearch] = useState(q)
  const [lastQ, setLastQ] = useState(q)
  const visible = useTabVisible()
  const queryClient = useQueryClient()

  // Keep the input in sync when q changes from the URL (Telegram link, back button).
  if (q !== lastQ) {
    setLastQ(q)
    setSearch(q)
  }

  // Delayed search: update the URL 350 ms after typing stops and reset to page 0.
  useEffect(() => {
    const trimmed = search.trim()
    if (trimmed === q) return undefined
    const timer = setTimeout(() => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          if (trimmed) next.set('q', trimmed)
          else next.delete('q')
          next.delete('page')
          return next
        },
        { replace: true },
      )
    }, 350)
    return () => clearTimeout(timer)
  }, [search, q, setParams])

  const orders = useQuery({
    queryKey: ['orders', { status, q, page, size: PAGE_SIZE }],
    queryFn: () => {
      const query = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE) })
      if (status) query.set('status', status)
      if (q) query.set('q', q)
      return api(`/admin/orders?${query.toString()}`)
    },
    placeholderData: keepPreviousData,
    refetchInterval: visible ? 30_000 : false,
  })

  const changeStatus = useMutation({
    mutationFn: ({ id, next }) => api(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status: next } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })

  const updateOrder = useMutation({
    mutationFn: ({ id, body }) => api(`/admin/orders/${id}`, { method: 'PATCH', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })

  const exportCsv = useMutation({
    mutationFn: () => {
      const query = new URLSearchParams()
      if (status) query.set('status', status)
      if (q) query.set('q', q)
      const suffix = query.toString()
      return apiDownload(`/admin/orders/export.csv${suffix ? `?${suffix}` : ''}`)
    },
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'orders.csv'
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    },
  })

  function updateFilter(key, value) {
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      if (value) next.set(key, value)
      else next.delete(key)
      if (key !== 'page') next.delete('page')
      return next
    })
  }

  const items = orders.data?.items ?? []
  const count = orders.data?.totalItems
  const totalPages = orders.data?.totalPages ?? 0
  const emptyLabel = status ? statusLabel(t, status) : ''

  return (
    <div className="flex flex-col gap-login-gutter-lg">
      <PageHeader
        title={t('ordersTitle')}
        description={t('ordersDescription')}
      >
        {count !== undefined && (
          <span className="font-login-mono text-login-mono-sm text-login-warm-chestnut tabular-nums">
            {t('orderCount', { count })}
          </span>
        )}
        <input
          type="search"
          aria-label={t('searchOrders')}
          placeholder={t('searchOrdersPlaceholder')}
          className={`${HEADER_INPUT_CLASS} min-w-56`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label={t('filterByStatus')}
          className={headerSelectClass}
          value={status}
          onChange={(e) => updateFilter('status', e.target.value)}
        >
          <option value="">{t('allStatuses')}</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(t, s)}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent disabled:cursor-not-allowed disabled:opacity-60"
          disabled={exportCsv.isPending}
          onClick={() => exportCsv.mutate()}
        >
          <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
            download
          </span>
          <span>{exportCsv.isPending ? t('exportingCsv') : t('exportCsv')}</span>
        </button>
      </PageHeader>

      <ErrorMessage
        error={orders.error ?? changeStatus.error ?? exportCsv.error}
        className="rounded-login-md border border-login-error/30 bg-login-error/10 px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-error"
      />

      {orders.isPending ? (
        <OrdersSkeleton label={t('loadingOrders')} />
      ) : items.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-login-gutter-sm rounded-login-lg border border-login-outline-variant bg-login-surface p-login-gutter-lg py-login-section text-center shadow-sm">
          <span className="material-symbols-outlined text-login-headline-md text-login-warm-chestnut" aria-hidden="true">
            inbox
          </span>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            {q.trim()
              ? t('noOrdersFound')
              : status
                ? t('noOrdersWithStatus', { status: emptyLabel })
                : t('noOrders')}
          </p>
        </section>
      ) : (
        <>
          <section aria-label={t('orderList')} className="flex flex-col gap-login-gutter-md">
            {items.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                busy={changeStatus.isPending && changeStatus.variables?.id === order.id}
                saving={updateOrder.isPending && updateOrder.variables?.id === order.id}
                onChangeStatus={(next) => changeStatus.mutate({ id: order.id, next })}
                onUpdate={(body) => updateOrder.mutateAsync({ id: order.id, body })}
              />
            ))}
          </section>
          {totalPages > 1 && (
            <nav
              aria-label={t('orderList')}
              className="flex flex-wrap items-center justify-between gap-login-gutter-sm"
            >
              <button
                type="button"
                disabled={page <= 0}
                onClick={() => updateFilter('page', page > 1 ? String(page - 1) : '')}
                className="inline-flex items-center justify-center rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent disabled:cursor-not-allowed disabled:opacity-60"
              >
                {t('previousPage')}
              </button>
              <span className="font-login-mono text-login-mono-sm text-login-on-surface-variant tabular-nums">
                {t('pageOf', { page: page + 1, total: totalPages })}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => updateFilter('page', String(page + 1))}
                className="inline-flex items-center justify-center rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent disabled:cursor-not-allowed disabled:opacity-60"
              >
                {t('nextPage')}
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}

function OrdersSkeleton({ label }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-login-gutter-md">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="grid grid-cols-1 items-start gap-login-gutter-lg rounded-login-lg border border-login-outline-variant bg-login-surface-container-high p-login-gutter-lg shadow-sm motion-safe:animate-pulse lg:grid-cols-12 lg:items-center"
        >
          <div className="flex flex-col gap-login-gutter-xs lg:col-span-4">
            <div className="flex flex-wrap items-center gap-login-gutter-sm">
              <span className="h-6 w-14 rounded-login-sm bg-login-surface/70"></span>
              <span className="h-[26px] w-36 rounded-login-sm bg-login-surface/70"></span>
              <span className="h-[26px] w-20 rounded-login-full bg-login-surface/70"></span>
            </div>
            <span className="h-5 w-48 rounded-login-sm bg-login-surface/70"></span>
            <span className="h-4 w-64 max-w-full rounded-login-sm bg-login-surface/70"></span>
          </div>
          <div className="flex flex-col gap-login-gutter-xs lg:col-span-4 lg:border-s lg:border-login-outline-variant lg:ps-login-gutter-lg">
            <span className="h-5 w-3/4 rounded-login-sm bg-login-surface/70"></span>
            <span className="h-5 w-1/2 rounded-login-sm bg-login-surface/70"></span>
          </div>
          <div className="flex items-center justify-start gap-login-gutter-sm lg:col-span-4 lg:justify-end">
            <span className="h-9 w-32 rounded-login-full bg-login-surface/70"></span>
            <span className="h-9 w-28 rounded-login-full bg-login-surface/70"></span>
          </div>
        </div>
      ))}
    </div>
  )
}
