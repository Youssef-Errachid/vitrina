import { formatDate, formatMAD } from '../../lib/format'
import { displayName } from '../../lib/langs'
import { whatsappLink } from '../../lib/whatsapp'
import { useAdminLang } from '../adminLangContext'
import { statusLabel } from '../i18n'
import { NEXT_STATUSES } from './orderStatus'
import StatusBadge from './StatusBadge'

const SELECT_CLASS =
  'login-select rounded-login-full bg-login-surface-container border border-login-outline-variant px-login-gutter-md py-login-gutter-sm pe-login-gutter-xl font-login-label text-login-label-lg text-login-on-surface focus:border-login-accent focus:ring-1 focus:ring-login-accent focus:outline-none transition-colors duration-login-state-change ease-login-state-change cursor-pointer disabled:cursor-not-allowed disabled:opacity-60'

export default function OrderCard({ order, busy, onChangeStatus }) {
  const { lang, t } = useAdminLang()
  const next = NEXT_STATUSES[order.status] ?? []

  return (
    <article className="grid grid-cols-1 items-start gap-login-gutter-lg rounded-login-lg border border-login-outline-variant bg-login-surface p-login-gutter-lg shadow-sm transition-colors duration-login-state-change ease-login-state-change hover:border-login-accent lg:grid-cols-12 lg:items-center">
      {/* Order & Customer */}
      <div className="flex flex-col gap-login-gutter-xs lg:col-span-4">
        <div className="flex flex-wrap items-center gap-login-gutter-sm">
          <span className="rounded-login-sm border border-login-outline-variant bg-login-surface-container px-login-gutter-sm py-login-gutter-xs font-login-mono text-login-mono-sm text-login-on-surface tabular-nums">
            #{order.id}
          </span>
          <h2 className="font-login-title text-login-title-lg text-login-on-surface">
            {order.customerName}
          </h2>
          <StatusBadge status={order.status} />
        </div>
        <p className="font-login-body text-login-body-md text-login-warm-chestnut tabular-nums">
          {formatDate(order.createdAt)} · {order.city}
        </p>
        <p className="font-login-mono text-login-mono-sm text-login-on-surface-variant tabular-nums">
          {order.address} · <span dir="ltr">{order.phone}</span>
        </p>
        {order.attribution && (
          <dl className="flex flex-wrap gap-x-login-gutter-md gap-y-login-gutter-xs font-login-body text-login-body-md text-login-on-surface-variant">
            {order.attribution.utmSource && (
              <div className="flex gap-1">
                <dt className="font-semibold">{t('orderSource')}:</dt>
                <dd>{order.attribution.utmSource}</dd>
              </div>
            )}
            {order.attribution.utmCampaign && (
              <div className="flex gap-1">
                <dt className="font-semibold">{t('orderCampaign')}:</dt>
                <dd>{order.attribution.utmCampaign}</dd>
              </div>
            )}
            {order.attribution.utmContent && (
              <div className="flex gap-1">
                <dt className="font-semibold">{t('orderContent')}:</dt>
                <dd>{order.attribution.utmContent}</dd>
              </div>
            )}
          </dl>
        )}
      </div>

      {/* Items & Payment */}
      <div className="flex flex-col gap-login-gutter-xs lg:col-span-4 lg:border-s lg:border-login-outline-variant lg:ps-login-gutter-lg">
        {order.items.map((item) => (
          <p key={item.productId} className="font-login-body text-login-body-md text-login-on-surface">
            {displayName(item.productNames, lang)} × {item.quantity} ·{' '}
            <span className="tabular-nums">{formatMAD(item.lineTotal)}</span>
          </p>
        ))}
        <div className="flex flex-wrap items-baseline gap-login-gutter-sm">
          <span className="font-login-label text-login-label-lg text-login-on-surface tabular-nums">
            {t('totalLabel')} {formatMAD(order.total)}
          </span>
          <span className="font-login-body text-login-body-md text-login-warm-chestnut">
            {t('cashOnDelivery')}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-start gap-login-gutter-sm lg:col-span-4 lg:justify-end">
        <a
          href={whatsappLink(order)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full bg-login-primary px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-primary transition-colors duration-login-state-change ease-login-state-change hover:bg-login-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
        >
          <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
            chat
          </span>
          <span>WhatsApp</span>
        </a>

        {next.length > 0 && (
          <select
            aria-label={t('changeOrderStatusAria', { id: order.id })}
            className={SELECT_CLASS}
            value={order.status}
            disabled={busy}
            onChange={(e) => {
              const value = e.target.value
              if (
                value &&
                confirm(
                  t('confirmStatusChange', {
                    id: order.id,
                    from: statusLabel(t, order.status),
                    to: statusLabel(t, value),
                  }),
                )
              ) {
                onChangeStatus(value)
              } else {
                e.target.value = order.status
              }
            }}
          >
            <option value={order.status} disabled>
              {busy ? t('saving') : statusLabel(t, order.status)}
            </option>
            {next.map((s) => (
              <option key={s} value={s}>
                {statusLabel(t, s)}
              </option>
            ))}
          </select>
        )}
      </div>
    </article>
  )
}
