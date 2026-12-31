import { useRef } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, apiDownload } from '../../lib/api'
import { useAdminLang } from '../adminLangContext'
import { statusLabel } from '../i18n'
import { invalidateAdminQueries } from '../invalidation'
import { ListSearch, ListSelect, Pagination, SortControls } from '../listControls'
import { useAdminListState, useClampPage, useScrollToTopOnPageChange } from '../listState'
import { ErrorMessage, PageHeader } from '../ui'
import { useTabVisible } from '../useTabVisible'
import OrderCard from './OrderCard'
import { ORDER_STATUSES } from './orderStatus'


export default function OrdersPage() {
  const { t } = useAdminLang()
  const visible = useTabVisible()
  const queryClient = useQueryClient()
  const list = useAdminListState({
    defaultSort: 'createdAt',
    defaultDir: 'desc',
    filters: { status: '' },
  })
  const { q, search, setSearch, page, setPage, size, setSize, sort, dir, setSort, toggleDir, filters, setFilter } = list
  const listTopRef = useRef(null)
  const { status } = filters

  const orders = useQuery({
    queryKey: ['orders', { status, q, sort, dir, page, size }],
    queryFn: () => {
      const query = new URLSearchParams({
        page: String(page),
        size: String(size),
        sort,
        dir,
      })
      if (status) query.set('status', status)
      if (q) query.set('q', q)
      return api(`/admin/orders?${query.toString()}`)
    },
    placeholderData: keepPreviousData,
    refetchInterval: visible ? 30_000 : false,
    refetchOnWindowFocus: true,
  })

  useClampPage(orders, page, setPage)
  useScrollToTopOnPageChange(page, listTopRef)

  const changeStatus = useMutation({
    mutationFn: ({ id, next }) => api(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status: next } }),
    onSuccess: () => invalidateAdminQueries(queryClient),
  })

  const updateOrder = useMutation({
    mutationFn: ({ id, body }) => api(`/admin/orders/${id}`, { method: 'PATCH', body }),
    onSuccess: () => invalidateAdminQueries(queryClient),
  })

  const exportCsv = useMutation({
    mutationFn: () => {
      const query = new URLSearchParams({ sort, dir })
      if (status) query.set('status', status)
      if (q) query.set('q', q)
      return apiDownload(`/admin/orders/export.csv?${query.toString()}`)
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

  const items = orders.data?.items ?? []
  const count = orders.data?.totalItems
  const emptyLabel = status ? statusLabel(t, status) : ''
  const sortOptions = [
    { value: 'createdAt', label: t('sortCreatedAt') },
    { value: 'customerName', label: t('sortCustomerName') },
    { value: 'city', label: t('sortCity') },
    { value: 'status', label: t('sortStatus') },
  ]

  return (
    <div className="flex flex-col gap-login-gutter-lg">
      <PageHeader title={t('ordersTitle')} description={t('ordersDescription')}>
        {count !== undefined && (
          <span className="font-login-mono text-login-mono-sm text-login-warm-chestnut tabular-nums">
            {t('orderCount', { count })}
          </span>
        )}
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

      <div className="flex flex-wrap items-center gap-login-gutter-sm">
        <ListSearch
          value={search}
          onChange={setSearch}
          label={t('searchOrders')}
          placeholder={t('searchOrdersPlaceholder')}
        />
        <ListSelect
          label={t('filterByStatus')}
          value={status}
          onChange={(value) => setFilter('status', value)}
        >
          <option value="">{t('allStatuses')}</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(t, s)}
            </option>
          ))}
        </ListSelect>
        <SortControls
          sort={sort}
          dir={dir}
          onSortChange={setSort}
          onToggleDir={toggleDir}
          options={sortOptions}
        />
      </div>

      <ErrorMessage
        error={orders.error ?? changeStatus.error ?? updateOrder.error ?? exportCsv.error}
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
          <section ref={listTopRef} aria-label={t('orderList')} className="scroll-mt-28 flex flex-col gap-login-gutter-md">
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
          <Pagination
            page={page}
            totalPages={orders.data?.totalPages ?? 0}
            totalItems={orders.data?.totalItems ?? 0}
            size={size}
            onPageChange={setPage}
            onSizeChange={setSize}
          />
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
