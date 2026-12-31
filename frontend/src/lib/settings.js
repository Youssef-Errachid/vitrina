import { api } from './api'

// Public store settings (WhatsApp number, Meta Pixel ID, legal info, landing texts).
// Editable by admins in /admin/settings, stored in the database, served by
// GET /api/public/settings. Nothing secret is ever stored or returned.
//
// The backend injects the settings into every rendered page as
// <script type="application/json" id="vitrina-settings"> so the storefront can
// read them synchronously without a network request. When the script tag is
// missing (Vite dev server), fall back to GET /api/public/settings. An error
// never blocks the page.

export function readSettingsFromScript() {
  if (typeof document === 'undefined') return null
  const el = document.getElementById('vitrina-settings')
  if (!el) return null
  try {
    const parsed = JSON.parse(el.textContent ?? '')
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

// Read synchronously on first import when the server rendered the page, so the
// first React render already has the settings (no flicker).
let cached = readSettingsFromScript()
let loading = null
const listeners = new Set()

function publish(value) {
  if (cached === value) return
  cached = value
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch {
      // a broken subscriber must not break settings loading or other subscribers
    }
  }
}

export function getSettingsSnapshot() {
  return cached
}

export function subscribeSettings(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// Resolves the current settings: script tag first (synchronous), then the cached
// value, then a fetch of GET /api/public/settings. Never rejects. A failed fetch
// keeps the page usable with defaults and does not cache the failure, so a later
// call can retry.
export async function loadSettings() {
  if (cached) return cached
  if (loading) return loading
  const request = Promise.resolve().then(async () => {
    const fromScript = readSettingsFromScript()
    if (fromScript) {
      publish(fromScript)
      return cached
    }
    try {
      const fetched = await api('/public/settings')
      if (fetched && typeof fetched === 'object') {
        publish(fetched)
      }
    } catch {
      // Backend unavailable or dev server without backend: keep defaults; allow retry.
    }
    return cached
  })
  loading = request
  request.then(
    () => { if (loading === request) loading = null },
    () => { if (loading === request) loading = null },
  )
  return request
}

// WhatsApp number to show customers; empty hides the WhatsApp buttons.
export function whatsappNumber(settings) {
  return settings && settings.whatsappNumber ? String(settings.whatsappNumber) : ''
}

// Meta Pixel ID; the setting is the only source. Empty disables the Pixel.
export function metaPixelId(settings) {
  return settings && settings.metaPixelId ? String(settings.metaPixelId) : ''
}

// Text for a given language from an { ar, fr, en } map, or '' when absent.
export function textForLang(map, lang) {
  if (!map) return ''
  const value = map[lang] ?? map.fr ?? map.en ?? map.ar ?? ''
  return String(value ?? '')
}

// Placeholder values on the privacy page. Empty means the line is hidden.
function placeholderValues(settings, lang) {
  return {
    LEGAL_NAME: textForLang(settings?.legalName, lang).trim(),
    LEGAL_ADDRESS: textForLang(settings?.legalAddress, lang).trim(),
    CONTACT_EMAIL: String(settings?.contactEmail ?? '').trim(),
    RETENTION_PERIOD: textForLang(settings?.retentionPeriod, lang).trim(),
    CNDP_NUMBER: String(settings?.cndpNumber ?? '').trim(),
  }
}

// Renders a privacy text line by line: every line containing a [PLACEHOLDER]
// whose value is empty is hidden entirely, so visitors never see brackets or
// dangling labels. A line with all values filled has its placeholders replaced.
export function renderPlaceholderLines(text, settings, lang) {
  const values = placeholderValues(settings, lang)
  const lines = []
  for (const rawLine of String(text ?? '').split('\n')) {
    const line = rawLine.trim()
    if (!line) continue
    const keys = [...line.matchAll(/\[([A-Z_]+)\]/g)].map((match) => match[1])
    const missing = keys.some((key) => !(key in values) || !values[key])
    if (missing) continue
    let out = line
    for (const [key, value] of Object.entries(values)) {
      out = out.replaceAll(`[${key}]`, value)
    }
    lines.push(out)
  }
  return lines
}

// Replaces [LEGAL_NAME], [LEGAL_ADDRESS], [CONTACT_EMAIL], [RETENTION_PERIOD]
// and [CNDP_NUMBER] placeholders in privacy texts with the settings values.
// Empty values disappear so a visitor never sees brackets.
export function applyPlaceholders(text, settings, lang) {
  return renderPlaceholderLines(text, settings, lang).join(' ')
}
