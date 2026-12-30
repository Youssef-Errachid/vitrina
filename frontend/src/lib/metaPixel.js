// Meta Pixel integration. Components never call fbq directly.
// Nothing is loaded or sent without explicit consent; an empty VITE_META_PIXEL_ID
// disables tracking silently. PageView is sent manually (no automatic history
// tracking), once per product view, as are ViewContent and InitiateCheckout.

import {
  CONSENT_GRANTED,
  clearMetaCookies,
  hasTrackingConsent,
  subscribeConsent,
} from './consent'

const PIXEL_ID = String(import.meta.env.VITE_META_PIXEL_ID ?? '').trim()
const CURRENCY = 'MAD'

let pixelInitialized = false
// One entry per mounted product page instance; switching products starts a new view.
const viewInstances = new Map()
let activeView = null
const sentPurchases = new Set()

function readCookie(name) {
  if (typeof document === 'undefined') return null
  try {
    for (const part of document.cookie.split(';')) {
      const index = part.indexOf('=')
      if (index < 0) continue
      if (part.slice(0, index).trim() === name) {
        return decodeURIComponent(part.slice(index + 1).trim()) || null
      }
    }
  } catch {
    // cookie access unavailable
  }
  return null
}

function installFbqStub() {
  if (typeof window === 'undefined') return
  if (window.fbq && !window.fbq.__vitrinaDisabled) return
  const fbq = function (...args) {
    if (fbq.callMethod) fbq.callMethod.apply(fbq, args)
    else fbq.queue.push(args)
  }
  fbq.push = fbq
  fbq.loaded = true
  fbq.version = '2.0'
  fbq.queue = []
  // Manual PageView only; the app uses history.replaceState for ?lang=.
  fbq.disablePushState = true
  window.fbq = fbq
  window._fbq = fbq
}

function loadPixel() {
  if (!PIXEL_ID || !hasTrackingConsent() || typeof document === 'undefined') return false
  if (pixelInitialized) return true
  installFbqStub()
  if (!window.fbq) return false
  try {
    window.fbq.disablePushState = true
    window.fbq('set', 'autoConfig', false, PIXEL_ID)
    window.fbq('init', PIXEL_ID)
    if (!document.querySelector('script[data-vitrina-meta-pixel]')) {
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://connect.facebook.net/en_US/fbevents.js'
      script.dataset.vitrinaMetaPixel = 'true'
      document.head.appendChild(script)
    }
    pixelInitialized = true
    return true
  } catch {
    return false
  }
}

function disablePixel() {
  pixelInitialized = false
  if (typeof window !== 'undefined' && window.fbq) {
    const noop = function () {}
    noop.push = noop
    noop.loaded = true
    noop.version = '2.0'
    noop.queue = []
    noop.disablePushState = true
    noop.__vitrinaDisabled = true
    try {
      window.fbq = noop
      window._fbq = noop
    } catch {
      // ignore
    }
  }
  if (typeof document !== 'undefined') {
    for (const script of document.querySelectorAll('script[data-vitrina-meta-pixel]')) {
      script.remove()
    }
  }
  clearMetaCookies()
}

function send(eventName, params, options) {
  if (!hasTrackingConsent() || !loadPixel()) return false
  try {
    if (options) window.fbq('track', eventName, params, options)
    else window.fbq('track', eventName, params)
    return true
  } catch {
    return false
  }
}

function contentParams({ productId, contentName, value, quantity }) {
  const params = {
    content_ids: [String(productId)],
    content_type: 'product',
    content_name: contentName,
    value: Number(value),
    currency: CURRENCY,
  }
  if (quantity != null) params.num_items = Number(quantity)
  return params
}

function sendView(view) {
  if (!view || !hasTrackingConsent() || !loadPixel()) return
  if (!view.record.pageView) {
    if (send('PageView')) view.record.pageView = true
  }
  if (!view.record.viewContent) {
    const params = contentParams(view)
    if (send('ViewContent', params)) view.record.viewContent = true
  }
}

function startConsentWatcher() {
  if (typeof window === 'undefined') return
  const sync = () => {
    if (hasTrackingConsent()) {
      if (activeView) sendView(activeView)
    } else {
      disablePixel()
    }
  }
  subscribeConsent((choice) => {
    if (choice === CONSENT_GRANTED) {
      // Consent given while a product page is open: send its view events now.
      if (activeView) sendView(activeView)
    } else {
      disablePixel()
    }
  })
  // Respect consent changes made on another page (e.g. returning via back/forward cache).
  window.addEventListener('pageshow', sync)
}
startConsentWatcher()

// Called only from the public /p/{slug} page; previews/demos/admin never call it.
// Returns a cleanup that deactivates this view on real navigation.
export function trackProductView(instanceId, { productId, contentName, value }) {
  const id = String(productId)
  let instance = viewInstances.get(instanceId)
  if (!instance || instance.productId !== id) {
    instance = {
      productId: id,
      record: { pageView: false, viewContent: false, initiateCheckout: false },
    }
    viewInstances.set(instanceId, instance)
  }
  const view = { productId: id, contentName, value, record: instance.record }
  activeView = view
  sendView(view)
  return () => {
    if (activeView === view) activeView = null
  }
}

export function trackInitiateCheckout({ productId, contentName, value }) {
  if (!activeView || activeView.productId !== String(productId)) return
  if (activeView.record.initiateCheckout) return
  if (!hasTrackingConsent()) return
  const params = contentParams({ productId, contentName, value })
  if (send('InitiateCheckout', params)) activeView.record.initiateCheckout = true
}

export function trackPurchase({ order, product, contentName, eventId }) {
  if (!order || !product) return
  if (!activeView || activeView.productId !== String(product.id)) return
  const id = String(eventId || order.metaEventId || order.id || '')
  if (!id || sentPurchases.has(id)) return
  if (!hasTrackingConsent()) return
  const quantity = order.items?.reduce((sum, item) => sum + Number(item.quantity || 0), 0) || 1
  const params = contentParams({
    productId: product.id,
    contentName,
    value: Number(order.total),
    quantity,
  })
  if (send('Purchase', params, { eventID: id })) sentPurchases.add(id)
}

export function createMetaEventId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16)
      crypto.getRandomValues(bytes)
      bytes[6] = (bytes[6] & 0x0f) | 0x40
      bytes[8] = (bytes[8] & 0x3f) | 0x80
      const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0'))
      return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`
    }
  } catch {
    // fall through to Math.random
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16)
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

// Tracking fields for OrderRequest. Without consent only the consent flag and a
// random event id are sent; cookies and page URL are omitted.
export function getMetaTrackingPayload() {
  const eventId = createMetaEventId()
  if (!hasTrackingConsent()) return { eventId, consent: false }
  return {
    eventId,
    consent: true,
    fbp: readCookie('_fbp'),
    fbc: readCookie('_fbc'),
    pageUrl: typeof window !== 'undefined' ? window.location.href : null,
  }
}
