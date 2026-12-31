import { formatMAD } from './format'

// wa.me needs the international number without "+".
// Moroccan local numbers (05/06/07 + 8 digits) become 212 + number without the 0.
export function whatsappNumber(phone) {
  const digits = phone.replace(/\D/g, '')
  if (phone.trim().startsWith('+')) return digits
  if (/^0[5-7]\d{8}$/.test(digits)) return `212${digits.slice(1)}`
  return digits
}

const MESSAGES = {
  ar: (order, items, total) =>
    `مرحباً ${order.customerName}، شكراً على طلبك رقم #${order.id} (${items})، المجموع ${total}، الدفع عند الاستلام. ` +
    (order.address
      ? `هل يمكنك تأكيد العنوان: ${order.address}، ${order.city}؟`
      : `ما هو عنوان التوصيل الخاص بك في ${order.city}؟`),
  fr: (order, items, total) =>
    `Bonjour ${order.customerName}, merci pour votre commande n°${order.id} (${items}), total ${total}, paiement à la livraison. ` +
    (order.address
      ? `Pouvez-vous confirmer votre adresse : ${order.address}, ${order.city} ?`
      : `Quelle est votre adresse de livraison à ${order.city} ?`),
  en: (order, items, total) =>
    `Hello ${order.customerName}, thank you for your order #${order.id} (${items}), total ${total}, cash on delivery. ` +
    (order.address
      ? `Can you confirm your address: ${order.address}, ${order.city}?`
      : `What is your delivery address in ${order.city}?`),
}

function productName(names, lang) {
  return names?.[lang] || names?.fr || names?.en || names?.ar || '—'
}

// Prefilled message the admin sends to confirm the order in the customer's language.
export function whatsappLink(order) {
  const lang = ['ar', 'fr', 'en'].includes(order.lang) ? order.lang : 'fr'
  const items = order.items
    .map((i) => `${productName(i.productNames, lang)} x${i.quantity}`)
    .join(', ')
  const text = MESSAGES[lang](order, items, formatMAD(order.total))
  return `https://wa.me/${whatsappNumber(order.phone)}?text=${encodeURIComponent(text)}`
}
