import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../lib/api'
import { getAttributionForOrder } from '../lib/attribution'
import { normalizeMoroccanPhone } from '../lib/phone'
import { getMetaTrackingPayload, trackInitiateCheckout, trackPurchase } from '../lib/metaPixel'
import { pick } from './i18n'
import { useStoreWhatsapp } from './storeConfig'
import { useLang } from './useLang'

const ERROR_KEYS = { 400: 'errorForm', 404: 'errorUnavailable', 429: 'errorTooMany' }

// Order form, then the confirmation with the WhatsApp button (cahier §4.2).
// `styles` lets each template restyle inputs and buttons.
const EMPTY_FORM = { customerName: '', phone: '', city: '', address: '', quantity: 1 }

function PrivacyLink({ lang, t }) {
  return (
    <p className="text-center text-sm">
      <a
        href={`/privacy?lang=${lang}`}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
      >
        {t('privacyPolicy')}
      </a>
    </p>
  )
}

function draftKey(productId) {
  return `vitrina.orderDraft.${productId}`
}

function readDraft(productId) {
  try {
    const raw = sessionStorage.getItem(draftKey(productId))
    if (!raw) return EMPTY_FORM
    const stored = JSON.parse(raw)
    if (!stored || typeof stored !== 'object') return EMPTY_FORM
    const draft = { ...EMPTY_FORM }
    for (const key of Object.keys(EMPTY_FORM)) {
      if (typeof stored[key] === 'string') draft[key] = stored[key]
    }
    return draft
  } catch {
    return EMPTY_FORM
  }
}

export default function OrderForm({ product, preview = false, styles }) {
  const { lang, t, money } = useLang()
  const storeWhatsapp = useStoreWhatsapp()
  const [form, setForm] = useState(() => (preview ? EMPTY_FORM : readDraft(product.id)))
  const [phoneError, setPhoneError] = useState(null)
  const phoneRef = useRef(null)
  const name = pick(product.translations, lang)?.name

  // Keep typed values when the visitor opens the privacy page and comes back.
  useEffect(() => {
    if (preview) return
    try {
      sessionStorage.setItem(draftKey(product.id), JSON.stringify(form))
    } catch {
      // storage unavailable: the opened privacy tab still keeps this page's state
    }
  }, [form, preview, product.id])

  const order = useMutation({
    mutationFn: async () => {
      const tracking = getMetaTrackingPayload()
      const placed = await api('/public/orders', {
        method: 'POST',
        body: {
          ...form,
          phone: normalizeMoroccanPhone(form.phone) ?? form.phone,
          lang,
          productId: product.id,
          quantity: Number(form.quantity),
          attribution: getAttributionForOrder(),
          ...tracking,
        },
      })
      return { ...placed, metaEventId: tracking.eventId }
    },
    onSuccess: (placed) => {
      if (!preview) trackPurchase({ order: placed, product, contentName: name, eventId: placed.metaEventId })
    },
  })

  useEffect(() => {
    if (!order.isSuccess || preview) return
    try {
      sessionStorage.removeItem(draftKey(product.id))
    } catch {
      // ignore
    }
  }, [order.isSuccess, preview, product.id])

  const firstInteraction = () => {
    if (!preview) {
      trackInitiateCheckout({ productId: product.id, contentName: name, value: Number(product.price) })
    }
  }
  const set = (field) => (e) => {
    firstInteraction()
    setForm((f) => ({ ...f, [field]: e.target.value }))
    if (field === 'phone' && phoneError && normalizeMoroccanPhone(e.target.value)) {
      setPhoneError(null)
    }
  }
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
        {storeWhatsapp && (
          <a
            href={`https://wa.me/${storeWhatsapp}?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            className="block rounded-xl border border-current px-6 py-3.5 font-bold transition-opacity hover:opacity-80"
          >
            {t('openWhatsApp')}
          </a>
        )}
        <PrivacyLink lang={lang} t={t} />
      </div>
    )
  }

  const field = (key, input, error = null) => (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{t(key)}</span>
      {input}
      {error && (
        <span id="order-phone-error" role="alert" className="mt-1 block text-sm text-[#BA1A1A]">
          {t(error)}
        </span>
      )}
    </label>
  )

  return (
    <form
      className={`space-y-3 ${styles.card}`}
      onSubmit={(e) => {
        e.preventDefault()
        if (preview) return
        if (!normalizeMoroccanPhone(form.phone)) {
          setPhoneError('errorInvalidPhone')
          phoneRef.current?.focus()
          return
        }
        setPhoneError(null)
        order.mutate()
      }}
    >
      <h2 className="text-xl font-bold">{t('orderTitle')}</h2>
      {field('name', <input required maxLength={150} autoComplete="name" className={styles.input}
                            onFocus={firstInteraction}
                            value={form.customerName} onChange={set('customerName')} />)}
      {field('phone', <input ref={phoneRef} type="tel" dir="ltr" inputMode="tel" autoComplete="tel"
                             placeholder="06 12 34 56 78" className={styles.input}
                             aria-invalid={phoneError ? 'true' : undefined}
                             aria-describedby={phoneError ? 'order-phone-error' : undefined}
                             onFocus={firstInteraction}
                             value={form.phone} onChange={set('phone')} />, phoneError)}
      {field('city', <input required maxLength={100} autoComplete="address-level2" className={styles.input}
                            onFocus={firstInteraction}
                            value={form.city} onChange={set('city')} />)}
      {field('addressOptional', <textarea rows={2} maxLength={500} autoComplete="street-address" className={styles.input}
                                          onFocus={firstInteraction}
                                          value={form.address} onChange={set('address')} />)}
      {field('quantity', <input required type="number" min={1} max={100} className={styles.input}
                                onFocus={firstInteraction}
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
      <PrivacyLink lang={lang} t={t} />
    </form>
  )
}
