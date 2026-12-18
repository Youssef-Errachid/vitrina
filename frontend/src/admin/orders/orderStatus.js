// Mirrors OrderStatus.java (docs/design/uml.md): which status can follow which.
export const ORDER_STATUSES = ['NEW', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED']

export const NEXT_STATUSES = {
  NEW: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
  CANCELLED: [],
  RETURNED: [],
}

export const STATUS_STYLES = {
  NEW: 'bg-blue-100 text-blue-800',
  CONFIRMED: 'bg-amber-100 text-amber-800',
  SHIPPED: 'bg-violet-100 text-violet-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-slate-200 text-slate-700',
  RETURNED: 'bg-red-100 text-red-800',
}
