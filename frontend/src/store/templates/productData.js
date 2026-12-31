// Read-only helpers shared by all templates. They only derive values from product data.
import { pick } from '../i18n'

// Image 1 is the main image; the other images form the gallery. Videos come after the images.
export function splitMedia(media = []) {
  const images = media.filter((m) => m.type === 'IMAGE')
  const videos = media.filter((m) => m.type === 'VIDEO')
  return { images, videos, main: images[0] ?? null, gallery: [...images, ...videos] }
}

export function averageRating(reviews = []) {
  if (reviews.length === 0) return null
  return Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
}

// Count of reviews per star, 5 down to 1.
export function ratingBreakdown(reviews = []) {
  return [5, 4, 3, 2, 1].map((stars) => ({ stars, count: reviews.filter((r) => r.rating === stars).length }))
}

export function discountPercent(price, oldPrice) {
  if (!oldPrice || Number(oldPrice) <= Number(price)) return 0
  return Math.round((1 - Number(price) / Number(oldPrice)) * 100)
}

// First paragraph, cut at a word boundary: for buy boxes and heroes.
export function excerpt(text, max = 220) {
  if (!text) return ''
  const first = text.split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim()
  if (first.length <= max) return first
  return `${first.slice(0, first.lastIndexOf(' ', max)).trim()}…`
}

// Category name in the visitor's language, taken from the product's own
// categoryNames map (no separate categories request needed).
export function useCategoryName(categoryNames, lang) {
  return pick(categoryNames, lang)
}
