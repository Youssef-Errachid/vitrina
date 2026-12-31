// Mirrors OrderStatus.java (docs/design/uml.md): which status can follow which.
export const ORDER_STATUSES = ['NEW', 'NO_ANSWER', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED']

export const NEXT_STATUSES = {
  NEW: ['NO_ANSWER', 'CONFIRMED', 'CANCELLED'],
  NO_ANSWER: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
  CANCELLED: [],
  RETURNED: [],
}

export const STATUS_LABELS = {
  NEW: 'New',
  NO_ANSWER: 'No answer',
  CONFIRMED: 'Confirmed',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURNED: 'Returned',
}

const BADGE_BASE =
  'font-login-mono text-login-mono-sm uppercase px-login-gutter-sm py-login-gutter-xs rounded-login-full'

// SHIPPED uses warm-chestnut instead of accent so ivory text clears WCAG AA (6.07:1).
export const STATUS_STYLES = {
  NEW: `${BADGE_BASE} bg-login-surface-container-high text-login-on-surface border border-login-accent`,
  NO_ANSWER: `${BADGE_BASE} bg-login-surface-container text-login-warm-chestnut border border-login-warm-chestnut`,
  CONFIRMED: `${BADGE_BASE} bg-login-roasted-umber text-login-ivory-cream`,
  SHIPPED: `${BADGE_BASE} bg-login-warm-chestnut text-login-ivory-cream`,
  DELIVERED: `${BADGE_BASE} bg-login-espresso text-login-ivory-cream`,
  CANCELLED: `${BADGE_BASE} bg-transparent text-login-warm-chestnut border border-login-muted-taupe line-through`,
  RETURNED: `${BADGE_BASE} bg-login-error/10 text-login-error border border-login-error/30`,
}
