export const BRAND_COLORS = {
  primary: '#1a365d',
  secondary: '#ed8936',
  accent: '#48bb78',
  danger: '#e53e3e',
  warning: '#ed8936',
  background: '#f7fafc',
  surface: '#ffffff',
  text: '#2d3748',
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
