export function formatMAD(value) {
  if (value === null || value === undefined) return ''
  return `${Number(value).toFixed(2)} MAD`
}

export function formatDate(iso) {
  if (!iso) return ''
  // Backend timestamps are UTC without an offset (LocalDateTime); treat them as UTC
  // and display them in UTC so the admin UI matches the database and CSV export.
  const utc = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}Z`
  return new Date(utc).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  })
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
