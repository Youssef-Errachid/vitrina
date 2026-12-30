// Tracking consent: "granted" or "denied"; no stored choice means not granted.
// Storage access is wrapped because private browsing can reject it.

const STORAGE_KEY = 'vitrina.tracking.consent'
const CHANGE_EVENT = 'vitrina:consent-change'

export const CONSENT_GRANTED = 'granted'
export const CONSENT_DENIED = 'denied'

// Fallback when storage is unavailable (private browsing); the choice then lasts for this page.
let memoryConsent = null

export function getConsent() {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === CONSENT_GRANTED || value === CONSENT_DENIED) {
      memoryConsent = value
      return value
    }
    if (value == null) return memoryConsent
  } catch {
    return memoryConsent
  }
  return memoryConsent
}

export function hasTrackingConsent() {
  return getConsent() === CONSENT_GRANTED
}

export function setConsent(choice) {
  const value = choice === CONSENT_GRANTED ? CONSENT_GRANTED : CONSENT_DENIED
  memoryConsent = value
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // storage unavailable: the in-memory choice still applies for this page
  }
  if (value === CONSENT_DENIED) {
    clearMetaCookies()
  }
  try {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: value }))
  } catch {
    // custom events unavailable
  }
  return value
}

export function clearMetaCookies() {
  if (typeof document === 'undefined') return
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : ''
  const host = typeof window !== 'undefined' ? window.location.hostname : ''
  const domains = ['', ...(host ? [`; domain=${host}`] : [])]
  if (host.includes('.')) {
    domains.push(`; domain=.${host}`)
    const parts = host.split('.')
    if (parts.length > 2) domains.push(`; domain=.${parts.slice(-2).join('.')}`)
  }
  for (const name of ['_fbp', '_fbc']) {
    for (const domain of domains) {
      try {
        document.cookie = `${name}=; Max-Age=0; path=/${domain}; SameSite=Lax${secure}`
      } catch {
        // ignore cookie failures
      }
    }
  }
}

export function subscribeConsent(listener) {
  const emit = () => listener(getConsent())
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) emit()
  }
  window.addEventListener(CHANGE_EVENT, emit)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, emit)
    window.removeEventListener('storage', onStorage)
  }
}
