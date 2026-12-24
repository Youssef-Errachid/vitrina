import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../lib/api'
import { pick } from './i18n'
import { STORE_WHATSAPP } from './storeConfig'
import { useLang } from './useLang'

const ERROR_KEYS = { 400: 'errorForm', 404: 'errorUnavailable', 429: 'errorTooMany' }

// Order form, then the confirmation with the WhatsApp button (cahier §4.2).
// `styles` lets each template restyle inputs and buttons.
export default function OrderForm({ product, preview = false, styles }) {
  const { lang, t, money } = useLang()
  const [form, setForm] = useState({ customerName: '', phone: '', city: '', address: '', quantity: 1 })
  const name = pick(product.translations, lang)?.name

  const order = useMutation({
    mutationFn: () => api('/public/orders', {
      method: 'POST',
      body: { ...form, productId: product.id, quantity: Number(form.quantity) },
    }),
  })

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  const total = Number(product.price) * Number(form.quantity || 1)

  if (order.isSuccess) {
    const placed = order.data
    const text = t('waMessage', { id: placed.id, product: name, qty: placed.items[0].quantity, total: money(placed.total) })
    return (
      <div className={`space-y-3 text-center ${styles.card}`}>
        <p className="text-4xl" aria-hidden="true">✓</p>
        <h2 className="text-xl font-bold">{t('orderReceived')}</h2>
        <p className="opacity-70">{t('orderNumber', { id: placed.id })}</p>
        <p>{name} × {placed.items[0].quantity}</p>
        <p className="text-lg font-bold">{t('total')}: {money(placed.total)} · {t('cod')}</p>
        <p className="text-sm opacity-70">{t('orderNext')}</p>
        {STORE_WHATSAPP && (
          <a
            href={`https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            className="block rounded-xl border border-current px-6 py-3.5 font-bold transition-opacity hover:opacity-80"
          >
            {t('openWhatsApp')}
          </a>
        )}
      </div>
    )
  }

  const field = (key, input) => (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{t(key)}</span>
      {input}
    </label>
  )

  return (
    <form
      className={`space-y-3 ${styles.card}`}
      onSubmit={(e) => {
        e.preventDefault()
        if (!preview) order.mutate()
      }}
    >
      <h2 className="text-xl font-bold">{t('orderTitle')}</h2>
      {field('name', <input required maxLength={150} autoComplete="name" className={styles.input}
                            value={form.customerName} onChange={set('customerName')} />)}
      {field('phone', <input required type="tel" dir="ltr" inputMode="tel" autoComplete="tel"
                             pattern="\+?[0-9][0-9 .\-]{7,24}" placeholder="06 12 34 56 78" className={styles.input}
                             value={form.phone} onChange={set('phone')} />)}
      {field('city', <input required maxLength={100} autoComplete="address-level2" className={styles.input}
                            value={form.city} onChange={set('city')} />)}
      {field('address', <textarea required rows={2} maxLength={500} autoComplete="street-address" className={styles.input}
                                  value={form.address} onChange={set('address')} />)}
      {field('quantity', <input required type="number" min={1} max={100} className={styles.input}
                                value={form.quantity} onChange={set('quantity')} />)}

      <p className="flex justify-between font-semibold">
        <span>{t('total')} ({t('cod')})</span>
        <span>{money(total)}</span>
      </p>

      {order.error && (
        <p role="alert" className="rounded-lg bg-[#BA1A1A] px-3 py-2 text-sm text-white">
          {t(ERROR_KEYS[order.error.status] ?? 'errorGeneric')}
        </p>
      )}

      <button type="submit" disabled={preview || order.isPending}
              className={`w-full rounded-xl px-6 py-3.5 text-lg font-bold disabled:opacity-60 ${styles.button}`}>
        {order.isPending ? t('sending') : t('confirmOrder')}
      </button>
    </form>
  )
}
