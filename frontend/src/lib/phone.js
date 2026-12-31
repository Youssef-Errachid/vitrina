// Same Moroccan phone rules as the backend helper (MoroccanPhone.java).
// Returns +212XXXXXXXXX, or null when the value is not an accepted Moroccan number.
function mapDigit(ch) {
  const code = ch.charCodeAt(0)
  if (code >= 48 && code <= 57) return ch
  if (code >= 0x0660 && code <= 0x0669) return String.fromCharCode(48 + code - 0x0660)
  if (code >= 0x06f0 && code <= 0x06f9) return String.fromCharCode(48 + code - 0x06f0)
  return null
}

function fromCountryCode(national) {
  if (/^0[5-7]\d{8}$/.test(national)) return `+212${national.slice(1)}`
  if (/^[5-7]\d{8}$/.test(national)) return `+212${national}`
  return null
}

export function normalizeMoroccanPhone(raw) {
  if (typeof raw !== 'string') return null
  let cleaned = ''
  for (const ch of raw) {
    const digit = mapDigit(ch)
    if (digit !== null) cleaned += digit
    else if (ch === '+' || /\s/.test(ch) || '.-()'.includes(ch)) cleaned += ch
    else return null
  }
  let value = cleaned.trim()
  const plus = value.startsWith('+')
  if (plus) value = value.slice(1)
  value = value.replace(/[\s.\-()]/g, '')
  if (!/^\d+$/.test(value)) return null
  if (plus) return value.startsWith('212') ? fromCountryCode(value.slice(3)) : null
  if (value.startsWith('00')) {
    return value.startsWith('00212') ? fromCountryCode(value.slice(5)) : null
  }
  if (value.startsWith('212')) return fromCountryCode(value.slice(3))
  if (/^0[5-7]\d{8}$/.test(value)) return `+212${value.slice(1)}`
  return null
}
