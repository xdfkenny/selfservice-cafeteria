export { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE } from './languages'
export type { SupportedLanguageCode } from './languages'

export { PRODUCT_CATEGORIES, CATEGORY_LABELS } from './categories'
export type { CategoryCode } from './categories'

export { ALLERGENS, ALLERGEN_LABELS } from './allergens'
export type { AllergenCode } from './allergens'

export { DIETARY_RESTRICTIONS, DIETARY_LABELS } from './dietary'
export type { DietaryCode } from './dietary'

export { BRAND_COLORS, KIOSK_CONFIG } from './theme'

export {
  P2P_PORT,
  MDNS_SERVICE,
  MDNS_TTL,
  PEER_TIMEOUT_MS,
  PEER_RACE_TIMEOUT_MS,
  HEARTBEAT_INTERVAL_MS,
  PEER_STALE_MS,
  PEER_DEAD_MS,
  JITTER_MIN_MS,
  JITTER_MAX_MS,
  CACHE_NEED_WAIT_MS,
  SEMAPHORE_MAX,
  SOCKET_IO_RETRY_INTERVALS,
  TOKEN_WINDOW_SECONDS,
} from './p2p'
