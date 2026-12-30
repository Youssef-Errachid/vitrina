// Ad-click attribution captured from /p/{slug} URLs and kept for the session.
// A new URL carrying utm/fbclid values replaces the whole previous set.

const STORAGE_KEY = 'vitrina.attribution'

const FIELDS = {
  utmSource: 'utm_source',
  utmMedium: 'utm_medium',
  utmCampaign: 'utm_campaign',
  utmContent: 'utm_content',
  utmTerm: 'utm_term',
  fbclid: 'fbclid',
}

function clean(value) {
  if (value == null) return null
  const trimmed = String(value).trim()
  return trimmed === '' ? null : trimmed
}

function readStored() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

// Call on product page loads. Only replaces the stored set when the URL contains
// at least one attribution value, so related-product navigation keeps the click data.
export function captureAttributionFromUrl(search = window.location.search) {
  try {
    const params = new URLSearchParams(search)
    const next = {}
    let hasValue = false
    for (const [key, param] of Object.entries(FIELDS)) {
      next[key] = clean(params.get(param))
      if (next[key]) hasValue = true
    }
    if (!hasValue) return readStored()
    next.capturedAt = Date.now()
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // storage unavailable: still return the current click values
    }
    return next
  } catch {
    return null
  }
}

export function getStoredAttribution() {
  return readStored()
}

export function getAttributionForOrder() {
  const stored = readStored()
  if (!stored) return null
  const attribution = {}
  let hasValue = false
  for (const key of Object.keys(FIELDS)) {
    const value = clean(stored[key])
    attribution[key] = value
    if (value) hasValue = true
  }
  return hasValue ? attribution : null
}

export function getAttributionCapturedAt() {
  const value = Number(readStored()?.capturedAt)
  return Number.isFinite(value) && value > 0 ? value : null
}
