import type {
  AdminNetworkCacheFreshness,
  AdminNetworkPeerStatus,
  AdminNetworkUptimeSource,
} from 'shared/types'

export function shortenMiddle(value?: string, head = 8, tail = 6): string {
  if (!value) return 'Unknown'
  if (value.length <= head + tail + 3) return value
  return `${value.slice(0, head)}...${value.slice(-tail)}`
}

export function formatTimestamp(value?: number): string {
  if (!value) return 'Unknown'

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(value)
}

export function formatRelativeTime(value?: number): string {
  if (!value) return 'Unknown'

  const diffSeconds = Math.round((value - Date.now()) / 1000)
  const absSeconds = Math.abs(diffSeconds)
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

  if (absSeconds < 60) return rtf.format(diffSeconds, 'second')

  const diffMinutes = Math.round(diffSeconds / 60)
  const absMinutes = Math.abs(diffMinutes)
  if (absMinutes < 60) return rtf.format(diffMinutes, 'minute')

  const diffHours = Math.round(diffMinutes / 60)
  const absHours = Math.abs(diffHours)
  if (absHours < 24) return rtf.format(diffHours, 'hour')

  const diffDays = Math.round(diffHours / 24)
  return rtf.format(diffDays, 'day')
}

export function formatDuration(seconds?: number): string {
  if (seconds === undefined) return 'Unknown'
  if (seconds < 60) return `${seconds}s`

  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

export function getPeerStatusLabel(status: AdminNetworkPeerStatus): string {
  if (status === 'alive') return 'Alive'
  if (status === 'stale') return 'Stale'
  return 'Dead'
}

export function getUptimeSourceLabel(source: AdminNetworkUptimeSource): string {
  if (source === 'reported') return 'Node uptime'
  if (source === 'observed') return 'Observed from here'
  return 'Unavailable'
}

export function getCacheFreshnessLabel(freshness: AdminNetworkCacheFreshness): string {
  if (freshness === 'fresh') return 'Fresh'
  if (freshness === 'aging') return 'Aging'
  if (freshness === 'expired') return 'Expired'
  return 'Missing'
}
