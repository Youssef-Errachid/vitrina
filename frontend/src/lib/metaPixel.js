// Meta Pixel integration. Components never call fbq directly.
// Nothing is loaded or sent without explicit consent; an empty Pixel ID
// disables tracking silently. The Pixel ID comes from the store settings
// (editable in /admin/settings).

import {
  getSettingsSnapshot,
  loadSettings,
  metaPixelId,
  subscribeSettings,
} from './settings'
import {
  CONSENT_GRANTED,
  clearMetaCookies,
  hasTrackingConsent,
  subscribeConsent,
} from './consent'

// The store setting is the only source. It is read synchronously from the
// server-injected script when present, or arrives later from
// GET /api/public/settings; events raised before it arrives are queued and
// flushed once, in order, when it becomes available.
let PIXEL_ID = metaPixelId(getSettingsSnapshot()).trim()
loadSettings()
subscribeSettings(() => {
  const next = metaPixelId(getSettingsSnapshot()).trim()
  if (next === PIXEL_ID) return
  PIXEL_ID = next
  onPixelIdChange()
})

const CURRENCY = 'MAD'

let pixelInitialized = false
let initializedPixelId = ''
// One entry per mounted product page instance; switching products starts a new view.
const viewInstances = new Map()
let activeView = null
let viewSequence = 0
const sentPurchases = new Set()

// Events accepted before the Pixel ID was available wait here and are sent
// exactly once when the setting arrives. Each key appears at most once.
const pendingEvents = []
const pendingKeys = new Set()

function isProductPage() {
  return typeof window !== 'undefined' && /^\/p\/[^/]+/.test(window.location.pathname)
}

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
  if (!PIXEL_ID || !hasTrackingConsent() || typeof document === 'undefined' || !isProductPage()) {
    return false
  }
  if (pixelInitialized) {
    if (initializedPixelId === PIXEL_ID) return true
    disablePixel()
  }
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
    initializedPixelId = PIXEL_ID
    pixelInitialized = true
    return true
  } catch {
    return false
  }
}

function disablePixel() {
  pixelInitialized = false
  initializedPixelId = ''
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

function clearPending() {
  pendingEvents.length = 0
  pendingKeys.clear()
}

function enqueue(key, eventName, params, options) {
  if (pendingKeys.has(key)) return true
  pendingKeys.add(key)
  pendingEvents.push({ key, eventName, params, options })
  return true
}

function trackNow(eventName, params, options) {
  if (!hasTrackingConsent() || !loadPixel()) return false
  try {
    if (options) window.fbq('track', eventName, params, options)
    else window.fbq('track', eventName, params)
    return true
  } catch {
    return false
  }
}

// Returns true when the event was sent or queued (waiting for the Pixel ID).
// Callers only mark an event as done on true, so it is never sent twice.
function send(eventName, params, options, key) {
  if (!hasTrackingConsent()) return false
  if (!PIXEL_ID) {
    return key ? enqueue(key, eventName, params, options) : false
  }
  return trackNow(eventName, params, options)
}

function flushPending() {
  if (!PIXEL_ID || !hasTrackingConsent() || !loadPixel()) return
  while (pendingEvents.length > 0) {
    const item = pendingEvents.shift()
    pendingKeys.delete(item.key)
    trackNow(item.eventName, item.params, item.options)
  }
}

function onPixelIdChange() {
  if (!PIXEL_ID) {
    clearPending()
    if (pixelInitialized) disablePixel()
    return
  }
  if (pixelInitialized && initializedPixelId !== PIXEL_ID) disablePixel()
  if (hasTrackingConsent()) {
    flushPending()
    if (activeView) sendView(activeView)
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
  if (!view || !hasTrackingConsent()) return
  if (!view.record.pageView) {
    if (send('PageView', null, null, `pageView:${view.uid}`)) view.record.pageView = true
  }
  if (!view.record.viewContent) {
    const params = contentParams(view)
    if (send('ViewContent', params, null, `viewContent:${view.uid}`)) view.record.viewContent = true
  }
}

function startConsentWatcher() {
  if (typeof window === 'undefined') return
  const sync = () => {
    if (hasTrackingConsent()) {
      if (activeView) sendView(activeView)
    } else {
      clearPending()
      disablePixel()
    }
  }
  subscribeConsent((choice) => {
    if (choice === CONSENT_GRANTED) {
      // Consent given while a product page is open: send its view events now.
      if (activeView) sendView(activeView)
    } else {
      clearPending()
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
      uid: ++viewSequence,
      record: { pageView: false, viewContent: false, initiateCheckout: false },
    }
    viewInstances.set(instanceId, instance)
  }
  const view = { uid: instance.uid, productId: id, contentName, value, record: instance.record }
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
  if (send('InitiateCheckout', params, null, `checkout:${activeView.uid}`)) {
    activeView.record.initiateCheckout = true
  }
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
  if (send('Purchase', params, { eventID: id }, `purchase:${id}`)) sentPurchases.add(id)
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
