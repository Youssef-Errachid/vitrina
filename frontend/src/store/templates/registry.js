// Template registry: template.code (a row of the template table) -> manifest + React component.
// To add Template 03: create templates/<code>/ with manifest.js and a component, register it
// below, and insert a row with the same code in a Flyway migration. Nothing else changes.
import EditorialTemplate from './editorial/EditorialTemplate'
import editorial from './editorial/manifest'
import MarketplaceTemplate from './marketplace/MarketplaceTemplate'
import marketplace from './marketplace/manifest'

const TEMPLATES = [
  { manifest: marketplace, Component: MarketplaceTemplate },
  { manifest: editorial, Component: EditorialTemplate },
]

const BY_CODE = Object.fromEntries(TEMPLATES.map((t) => [t.manifest.code, t]))

export const FALLBACK_CODE = 'marketplace'

// Unknown codes (e.g. a row without a component yet) fall back to Marketplace so a page always renders.
export function getTemplate(code) {
  return BY_CODE[code] ?? BY_CODE[FALLBACK_CODE]
}

export function hasTemplate(code) {
  return Boolean(BY_CODE[code])
}
