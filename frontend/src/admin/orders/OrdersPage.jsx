import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { api } from '../../lib/api'
import { useAdminLang } from '../adminLangContext'
import { statusLabel } from '../i18n'
import { ErrorMessage, headerSelectClass, PageHeader } from '../ui'
import OrderCard from './OrderCard'
import { ORDER_STATUSES } from './orderStatus'

export default function OrdersPage() {
  const { t } = useAdminLang()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const queryClient = useQueryClient()

  const orders = useQuery({
    queryKey: ['orders', status],
    queryFn: () => api(`/admin/orders${status ? `?status=${status}` : ''}`),
  })

  const changeStatus = useMutation({
    mutationFn: ({ id, next }) => api(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status: next } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })

  const count = orders.data?.length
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
        <select
          aria-label={t('filterByStatus')}
          className={headerSelectClass}
          value={status}
          onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}
        >
          <option value="">{t('allStatuses')}</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(t, s)}
            </option>
          ))}
        </select>
      </PageHeader>

      <ErrorMessage
        error={orders.error ?? changeStatus.error}
        className="rounded-login-md border border-login-error/30 bg-login-error/10 px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-error"
      />

      {orders.isPending ? (
        <OrdersSkeleton label={t('loadingOrders')} />
      ) : orders.data?.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-login-gutter-sm rounded-login-lg border border-login-outline-variant bg-login-surface p-login-gutter-lg py-login-section text-center shadow-sm">
          <span className="material-symbols-outlined text-login-headline-md text-login-warm-chestnut" aria-hidden="true">
            inbox
          </span>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            {status ? t('noOrdersWithStatus', { status: emptyLabel }) : t('noOrders')}
          </p>
        </section>
      ) : (
        <section aria-label={t('orderList')} className="flex flex-col gap-login-gutter-md">
          {orders.data?.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              busy={changeStatus.isPending && changeStatus.variables?.id === order.id}
              onChangeStatus={(next) => changeStatus.mutate({ id: order.id, next })}
            />
          ))}
        </section>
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
