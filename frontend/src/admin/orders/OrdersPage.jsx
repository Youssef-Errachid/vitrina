import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { api } from '../../lib/api'
import { formatDate, formatMAD } from '../../lib/format'
import { displayName } from '../../lib/langs'
import { whatsappLink } from '../../lib/whatsapp'
import { Card, ErrorMessage, inputClass, Loading, PageHeader } from '../ui'
import { NEXT_STATUSES, ORDER_STATUSES, STATUS_STYLES } from './orderStatus'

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

  return (
    <>
      <PageHeader title="Orders">
        <select
          aria-label="Filter by status"
          className={inputClass}
          value={status}
          onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </PageHeader>

      <ErrorMessage error={orders.error ?? changeStatus.error} />
      {orders.isPending ? (
        <Loading />
      ) : orders.data?.length === 0 ? (
        <p className="text-sm text-slate-500">No orders{status ? ` with status ${status}` : ''}.</p>
      ) : (
        <ul className="space-y-3">
          {orders.data?.map((order) => (
            <li key={order.id}>
              <OrderCard
                order={order}
                busy={changeStatus.isPending && changeStatus.variables?.id === order.id}
                onChangeStatus={(next) => changeStatus.mutate({ id: order.id, next })}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function OrderCard({ order, busy, onChangeStatus }) {
  const next = NEXT_STATUSES[order.status]
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium text-slate-900">
            #{order.id} · {order.customerName}, {order.city}
          </p>
          <p className="text-xs text-slate-500">{formatDate(order.createdAt)}</p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[order.status]}`}>
          {order.status}
        </span>
      </div>

      <ul className="mt-3 text-sm text-slate-700">
        {order.items.map((item) => (
          <li key={item.productId}>
            {displayName(item.productNames)} × {item.quantity} · {formatMAD(item.lineTotal)}
          </li>
        ))}
      </ul>
      <p className="mt-1 text-sm font-semibold text-slate-900">Total: {formatMAD(order.total)} (cash on delivery)</p>
      <p className="mt-1 text-sm text-slate-600">
        {order.address} · <span dir="ltr">{order.phone}</span>
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a
          href={whatsappLink(order)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-500"
        >
          WhatsApp
        </a>
        {next.length > 0 && (
          <select
            aria-label={`Change status of order ${order.id}`}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            value=""
            disabled={busy}
            onChange={(e) => {
              const value = e.target.value
              if (value && confirm(`Change order #${order.id} from ${order.status} to ${value}?`)) {
                onChangeStatus(value)
              }
            }}
          >
            <option value="">{busy ? 'Saving…' : 'Change status…'}</option>
            {next.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        )}
      </div>
    </Card>
  )
}
