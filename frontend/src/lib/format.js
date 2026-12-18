export function formatMAD(value) {
  if (value === null || value === undefined) return ''
  return `${Number(value).toFixed(2)} MAD`
}

export function formatDate(iso) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}

// "Black Runner 2" -> "black-runner-2", matching the backend slug pattern.
export function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150)
}
