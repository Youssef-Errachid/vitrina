// Content languages required by the cahier des charges, in tab order.
export const LANGS = [
  { code: 'ar', label: 'Arabic', dir: 'rtl' },
  { code: 'fr', label: 'French', dir: 'ltr' },
  { code: 'en', label: 'English', dir: 'ltr' },
]

export function byLang(make) {
  return Object.fromEntries(LANGS.map((l) => [l.code, make(l.code)]))
}

// Name shown in admin lists: English first, then French, then Arabic.
export function displayName(names) {
  return names?.en || names?.fr || names?.ar || '—'
}
