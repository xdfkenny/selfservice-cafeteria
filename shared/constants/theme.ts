export const BRAND_COLORS = {
  primary: '#1677ff',
  secondary: '#07c160',
  accent: '#fa8c16',
  danger: '#d9363e',
  warning: '#fa8c16',
  background: '#eef3f8',
  surface: '#ffffff',
  text: '#102033',
}

export const KIOSK_CONFIG = {
  screenWidth: 1920,
  screenHeight: 1080,
  minTouchTarget: 56,
  sessionTimeoutSeconds: 60,
  maxPinAttempts: 3,
  pinMinLength: 4,
  pinMaxLength: 6,
} as const
