import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { api } from '../../lib/api'
import { ErrorMessage } from '../ui'
import OrderCard from './OrderCard'
import { ORDER_STATUSES, STATUS_LABELS } from './orderStatus'

const FILTER_CLASS =
  'login-select rounded-login-full bg-login-surface border border-login-outline-variant px-login-gutter-md py-login-gutter-sm pr-login-gutter-xl font-login-label text-login-label-lg text-login-on-surface focus:border-login-accent focus:ring-1 focus:ring-login-accent focus:outline-none transition-colors duration-login-state-change ease-login-state-change cursor-pointer'

export default function OrdersPage() {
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
  const emptyLabel = status ? STATUS_LABELS[status] ?? status : ''

  return (
    <div className="flex flex-col gap-login-gutter-lg">
      <section className="flex flex-col justify-between gap-login-gutter-md border-b border-login-outline-variant pb-login-gutter-md sm:flex-row sm:items-end">
        <div className="flex flex-col gap-login-gutter-xs">
          <h1 className="font-login-headline text-login-headline-lg text-login-on-surface">Orders</h1>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            Review incoming storefront orders, update fulfillment status, and reach customers directly.
          </p>
        </div>

        <div className="flex items-center gap-login-gutter-md">
          {count !== undefined && (
            <span className="font-login-mono text-login-mono-sm text-login-warm-chestnut tabular-nums">
              {count} {count === 1 ? 'order' : 'orders'}
            </span>
          )}
          <select
            aria-label="Filter by status"
            className={FILTER_CLASS}
            value={status}
            onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </section>

      <ErrorMessage
        error={orders.error ?? changeStatus.error}
        className="rounded-login-md border border-login-error/30 bg-login-error/10 px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-error"
      />

      {orders.isPending ? (
        <OrdersSkeleton />
      ) : orders.data?.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-login-gutter-sm rounded-login-lg border border-login-outline-variant bg-login-surface p-login-gutter-lg py-login-section text-center shadow-sm">
          <span className="material-symbols-outlined text-login-headline-md text-login-warm-chestnut" aria-hidden="true">
            inbox
          </span>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            {status ? `No ${emptyLabel} orders.` : 'No orders yet.'}
          </p>
        </section>
      ) : (
        <section aria-label="Order list" className="flex flex-col gap-login-gutter-md">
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

function OrdersSkeleton() {
  return (
    <div role="status" aria-label="Loading orders" className="flex flex-col gap-login-gutter-md">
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
          <div className="flex flex-col gap-login-gutter-xs lg:col-span-4 lg:border-l lg:border-login-outline-variant lg:pl-login-gutter-lg">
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
