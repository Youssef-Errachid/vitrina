// Landing-only language primitives. Keeping the store/admin translation
// catalog out of the landing entry chunk shortens the first-load script.

export const LANDING_LANGS = [
  { code: 'ar', label: 'العربية', dir: 'rtl' },
  { code: 'fr', label: 'Français', dir: 'ltr' },
  { code: 'en', label: 'English', dir: 'ltr' },
]

export const FALLBACK_LANG = 'fr'

// ?lang= in the link, then the visitor's last choice, then the browser language, then French.
export function initialLandingLang() {
  const supported = LANDING_LANGS.map((l) => l.code)
  const fromUrl = new URLSearchParams(window.location.search).get('lang')
  if (supported.includes(fromUrl)) return fromUrl
  try {
    const saved = localStorage.getItem('vitrina.lang')
    if (supported.includes(saved)) return saved
  } catch {
    // storage unavailable
  }
  for (const browserLang of navigator.languages ?? [navigator.language]) {
    const code = browserLang?.slice(0, 2).toLowerCase()
    if (supported.includes(code)) return code
  }
  return FALLBACK_LANG
}

// Picks the visitor's language from a { ar, fr, en } map, falling back to any filled one.
export function pick(map, lang) {
  if (!map) return undefined
  return map[lang] ?? map[FALLBACK_LANG] ?? map.en ?? map.ar
}
