// Each template's own colour, used when the product has no custom colour.
export const TEMPLATE_COLORS = {
  classic: '#059669',
  bold: '#fbbf24',
  minimal: '#1c1917',
}

export const DEFAULT_THEME = { primaryColor: null, showDescription: true, showFeatures: true, showFaq: true }

// Black or white text, whichever reads better on the given colour.
export function textOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return lum > 0.55 ? '#111827' : '#ffffff'
}
