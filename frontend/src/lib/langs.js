// Content languages required by the cahier des charges, in tab order.
export const LANGS = [
  { code: 'ar', label: 'Arabic', dir: 'rtl' },
  { code: 'fr', label: 'French', dir: 'ltr' },
  { code: 'en', label: 'English', dir: 'ltr' },
]

export function byLang(make) {
  return Object.fromEntries(LANGS.map((l) => [l.code, make(l.code)]))
}

// Name shown in admin lists: in the admin language when available,
// then English, French and Arabic.
export function displayName(names, lang) {
  return (lang && names?.[lang]) || names?.en || names?.fr || names?.ar || '—'
}
