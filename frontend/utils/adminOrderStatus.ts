export type AdminOrderTagType = 'success' | 'warning' | 'info' | 'danger'
export type AdminOrderTagEffect = 'dark' | 'plain'

const STATUS_LABEL_KEYS: Record<string, string> = {
  pending: 'admin.orders.pending',
  preparing: 'admin.orders.preparing',
  ready: 'admin.orders.ready',
  'picked-up': 'admin.orders.pickedUp',
  cancelled: 'admin.orders.cancelled',
}

const STATUS_TAG_TYPES: Record<string, AdminOrderTagType> = {
  pending: 'warning',
  preparing: 'info',
  ready: 'success',
  'picked-up': 'success',
  cancelled: 'danger',
}

export function getAdminOrderStatusLabelKey(status: string): string {
  return STATUS_LABEL_KEYS[status] || status
}

export function getAdminOrderStatusTagType(status: string): AdminOrderTagType {
  return STATUS_TAG_TYPES[status] || 'info'
}

export function getAdminOrderStatusTagEffect(status: string): AdminOrderTagEffect {
  return status === 'cancelled' ? 'plain' : 'dark'
}
