// Template configuration helpers. Product content never lives here: a template only decides
// how the same product data looks (colour, which sections are shown, display options).

// Shape of product.theme (theme_config). Section flags are shared by all templates;
// options are kept per template code, so switching templates and back restores them.
export const DEFAULT_THEME = {
  primaryColor: null,
  showDescription: true,
  showFeatures: true,
  showFaq: true,
  showReviews: true,
  showRelated: true,
  options: {},
}

// Every section a template can support. Templates list the ones they render in their manifest.
export const SECTIONS = [
  { key: 'description', flag: 'showDescription', label: 'Description' },
  { key: 'features', flag: 'showFeatures', label: 'Features' },
  { key: 'reviews', flag: 'showReviews', label: 'Customer reviews' },
  { key: 'faq', flag: 'showFaq', label: 'FAQ' },
  { key: 'related', flag: 'showRelated', label: 'Related products' },
]

// Black or white text, whichever reads better on the given colour.
export function textOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return lum > 0.55 ? '#111827' : '#ffffff'
}

// Default value of each option declared by a manifest.
export function defaultOptions(manifest) {
  return Object.fromEntries(manifest.options.map((o) => [o.key, o.default]))
}

// Stored theme + manifest -> what a template needs to render.
export function resolveTheme(storedTheme, manifest) {
  const theme = { ...DEFAULT_THEME, ...storedTheme }
  const accent = theme.primaryColor ?? manifest.defaultColor
  const show = Object.fromEntries(
    SECTIONS.map((s) => [s.key, manifest.sections.includes(s.key) && theme[s.flag] !== false]),
  )
  const saved = theme.options?.[manifest.code] ?? {}
  const options = defaultOptions(manifest)
  for (const o of manifest.options) {
    if (o.choices.some((c) => c.value === saved[o.key])) options[o.key] = saved[o.key]
  }
  return { accent, onAccent: textOn(accent), show, options }
}
