import { displayName } from './langs'
import { formatMAD } from './format'

// wa.me needs the international number without "+".
// Moroccan local numbers (05/06/07 + 8 digits) become 212 + number without the 0.
export function whatsappNumber(phone) {
  const digits = phone.replace(/\D/g, '')
  if (phone.trim().startsWith('+')) return digits
  if (/^0[5-7]\d{8}$/.test(digits)) return `212${digits.slice(1)}`
  return digits
}

// Prefilled message the admin sends to confirm the order. Edit the wording here.
export function whatsappLink(order) {
  const items = order.items.map((i) => `${displayName(i.productNames)} x${i.quantity}`).join(', ')
  const text =
    `Hello ${order.customerName}, thank you for your order #${order.id} (${items}), ` +
    `total ${formatMAD(order.total)}, cash on delivery. Can you confirm your address: ${order.address}, ${order.city}?`
  return `https://wa.me/${whatsappNumber(order.phone)}?text=${encodeURIComponent(text)}`
}
