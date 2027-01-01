import { useRef, useState } from 'react'
import { formatDate, formatMAD } from '../../lib/format'
import { displayName } from '../../lib/langs'
import { normalizeMoroccanPhone } from '../../lib/phone'
import { whatsappLink } from '../../lib/whatsapp'
import { useAdminLang } from '../adminLangContext'
import { adminLangLabel, statusLabel } from '../i18n'
import { ErrorMessage } from '../ui'
import { NEXT_STATUSES } from './orderStatus'
import StatusBadge from './StatusBadge'

const SELECT_CLASS =
  'login-select rounded-login-full bg-login-surface-container border border-login-outline-variant px-login-gutter-md py-login-gutter-sm pe-login-gutter-xl font-login-label text-login-label-lg text-login-on-surface focus:border-login-accent focus:ring-1 focus:ring-login-accent focus:outline-none transition-colors duration-login-state-change ease-login-state-change cursor-pointer disabled:cursor-not-allowed disabled:opacity-60'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent disabled:cursor-not-allowed disabled:opacity-60'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full bg-login-primary px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-primary transition-colors duration-login-state-change ease-login-state-change hover:bg-login-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent disabled:cursor-not-allowed disabled:opacity-60'

const INPUT_CLASS =
  'w-full rounded-login-md border border-login-outline-variant bg-login-surface-container px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-on-surface focus:border-login-accent focus:outline-none focus:ring-1 focus:ring-login-accent'

const FIELD_LABEL_CLASS = 'mb-1 block font-login-label text-login-label-sm text-login-on-surface-variant'

function EditOrderForm({ order, saving, onCancel, onUpdate }) {
  const { t } = useAdminLang()
  const [form, setForm] = useState({
    customerName: order.customerName ?? '',
    phone: order.phone ?? '',
    city: order.city ?? '',
    address: order.address ?? '',
    note: order.note ?? '',
  })
  const [phoneError, setPhoneError] = useState(null)
  const [saveError, setSaveError] = useState(null)
  const phoneRef = useRef(null)

  const set = (field) => (e) => {
    setForm((current) => ({ ...current, [field]: e.target.value }))
    if (field === 'phone' && phoneError && normalizeMoroccanPhone(e.target.value)) {
      setPhoneError(null)
    }
  }

  async function submit(e) {
    e.preventDefault()
    setSaveError(null)
    const phone = normalizeMoroccanPhone(form.phone)
    if (!phone) {
      setPhoneError(t('invalidPhone'))
      phoneRef.current?.focus()
      return
    }
    const customerName = form.customerName.trim()
    const city = form.city.trim()
    if (!customerName || !city) {
      setSaveError(new Error(t('requiredFields')))
      return
    }
    setPhoneError(null)
    try {
      await onUpdate({
        customerName,
        phone,
        city,
        address: form.address.trim(),
        note: form.note.trim(),
      })
    } catch (error) {
      setSaveError(error)
    }
  }

  return (
    <article className="rounded-login-lg border border-login-accent bg-login-surface p-login-gutter-lg shadow-sm">
      <form className="flex flex-col gap-login-gutter-md" onSubmit={submit}>
        <h2 className="font-login-title text-login-title-lg text-login-on-surface">
          {t('editOrder')} #{order.id}
        </h2>
        <div className="grid grid-cols-1 gap-login-gutter-md md:grid-cols-2">
          <label className="block">
            <span className={FIELD_LABEL_CLASS}>{t('customerName')}</span>
            <input
              required
              maxLength={150}
              autoComplete="name"
              className={INPUT_CLASS}
              value={form.customerName}
              onChange={set('customerName')}
            />
          </label>
          <label className="block">
            <span className={FIELD_LABEL_CLASS}>{t('phone')}</span>
            <input
              ref={phoneRef}
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              placeholder="06 12 34 56 78"
              className={INPUT_CLASS}
              aria-invalid={phoneError ? 'true' : undefined}
              aria-describedby={phoneError ? `order-${order.id}-phone-error` : undefined}
              value={form.phone}
              onChange={set('phone')}
            />
            {phoneError && (
              <span
                id={`order-${order.id}-phone-error`}
                role="alert"
                className="mt-1 block font-login-body text-login-body-sm text-login-error"
              >
                {phoneError}
              </span>
            )}
          </label>
          <label className="block">
            <span className={FIELD_LABEL_CLASS}>{t('city')}</span>
            <input
              required
              maxLength={100}
              autoComplete="address-level2"
              className={INPUT_CLASS}
              value={form.city}
              onChange={set('city')}
            />
          </label>
          <label className="block">
            <span className={FIELD_LABEL_CLASS}>{t('addressOptional')}</span>
            <textarea
              rows={2}
              maxLength={500}
              autoComplete="street-address"
              className={INPUT_CLASS}
              value={form.address}
              onChange={set('address')}
            />
          </label>
          <label className="block md:col-span-2">
            <span className={FIELD_LABEL_CLASS}>{t('note')}</span>
            <textarea
              rows={3}
              maxLength={1000}
              className={INPUT_CLASS}
              value={form.note}
              onChange={set('note')}
            />
            <span className="mt-1 block font-login-body text-login-body-sm text-login-on-surface-variant">
              {t('noteHint')}
            </span>
          </label>
        </div>
        <ErrorMessage
          error={saveError}
          className="rounded-login-md border border-login-error/30 bg-login-error/10 px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-error"
        />
        <div className="flex flex-wrap items-center justify-end gap-login-gutter-sm">
          <button type="button" className={SECONDARY_BUTTON_CLASS} disabled={saving} onClick={onCancel}>
            {t('cancel')}
          </button>
          <button type="submit" className={PRIMARY_BUTTON_CLASS} disabled={saving}>
            {saving ? t('saving') : t('saveChanges')}
          </button>
        </div>
      </form>
    </article>
  )
}

export default function OrderCard({ order, busy, saving, onChangeStatus, onUpdate }) {
  const { lang, t } = useAdminLang()
  const [editing, setEditing] = useState(false)
  const next = NEXT_STATUSES[order.status] ?? []

  if (editing) {
    return (
      <EditOrderForm
        order={order}
        saving={saving}
        onCancel={() => setEditing(false)}
        onUpdate={async (body) => {
          await onUpdate(body)
          setEditing(false)
        }}
      />
    )
  }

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
          <bdi dir="ltr">{formatDate(order.createdAt)}</bdi> · <bdi>{order.city}</bdi>
        </p>
        <p className="font-login-body text-login-body-sm text-login-on-surface-variant">
          {t('customerLanguage')}:{' '}
          {order.lang ? adminLangLabel(t, order.lang) : t('notProvided')}
        </p>
        <p className="font-login-mono text-login-mono-sm text-login-on-surface-variant tabular-nums">
          {order.address && <>{order.address} · </>}
          <bdi dir="ltr">{order.phone}</bdi>
        </p>
        {order.duplicateOfOrderId && (
          <p className="font-login-label text-login-label-sm text-login-warm-chestnut">
            {t('possibleDuplicate', { id: order.duplicateOfOrderId })}
          </p>
        )}
        {order.note && (
          <p className="whitespace-pre-wrap break-words font-login-body text-login-body-md text-login-on-surface-variant">
            <span className="font-semibold">{t('noteLabel')}:</span> {order.note}
          </p>
        )}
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
            <bdi dir="ltr" className="tabular-nums">{formatMAD(item.lineTotal)}</bdi>
          </p>
        ))}
        <div className="flex flex-wrap items-baseline gap-login-gutter-sm">
          <span className="font-login-label text-login-label-lg text-login-on-surface tabular-nums">
            {t('totalLabel')} <bdi dir="ltr">{formatMAD(order.total)}</bdi>
          </span>
          <span className="font-login-body text-login-body-md text-login-warm-chestnut">
            {t('cashOnDelivery')}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-start gap-login-gutter-sm lg:col-span-4 lg:justify-end">
        <button
          type="button"
          aria-label={t('editOrderAria', { id: order.id })}
          className={SECONDARY_BUTTON_CLASS}
          onClick={() => setEditing(true)}
        >
          <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
            edit
          </span>
          <span>{t('edit')}</span>
        </button>

        <a
          href={whatsappLink(order)}
          target="_blank"
          rel="noreferrer"
          className={PRIMARY_BUTTON_CLASS}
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
              const message = t('confirmStatusChange', {
                id: order.id,
                from: statusLabel(t, order.status),
                to: statusLabel(t, value),
              })
              const confirmation =
                value === 'SHIPPED' && !order.address
                  ? `${message}\n\n${t('shippingWithoutAddress')}`
                  : message
              if (value && confirm(confirmation)) {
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
