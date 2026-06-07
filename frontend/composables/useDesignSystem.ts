/**
 * McDonald's Kiosk Design System - Composable
 * Provides design tokens matching the specification
 */

export const KIOSK_DESIGN_TOKENS = {
  colors: {
    primary: {
      warmEmber: '#FF8C42',
      paleGold: '#FFF275',
      stoneGray: '#5C6D70',
      darkSlate: '#484A47',
    },
    semantic: {
      success: '#56A3A6',
      warning: '#FF8C42',
      error: '#D50000',
      info: '#5C6D70',
    },
    darkMode: {
      background: '#121212',
      surface: '#1E1E1E',
      primaryText: 'rgba(255, 255, 255, 0.87)',
      secondaryText: 'rgba(255, 255, 255, 0.6)',
    },
  },

  typography: {
    fontFamily: {
      primary: 'Speedee, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      fallback: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      monospace: 'SF Mono, Monaco, "Cascadia Code", monospace',
    },
    scale: {
      displayXL: { size: '48px', lineHeight: '56px', weight: '700' },
      displayL: { size: '36px', lineHeight: '44px', weight: '700' },
      displayM: { size: '28px', lineHeight: '36px', weight: '600' },
      bodyL: { size: '20px', lineHeight: '28px', weight: '400' },
      bodyM: { size: '16px', lineHeight: '24px', weight: '400' },
      bodyS: { size: '14px', lineHeight: '20px', weight: '400' },
      label: { size: '12px', lineHeight: '16px', weight: '600' },
    },
    responsive: {
      body: 'clamp(16px, 1.5vw, 20px)',
    },
  },

  spacing: {
    grid: 8,
    micro: '4px',
    small: ['8px', '16px'],
    medium: ['24px', '32px'],
    large: ['48px', '64px'],
    xlarge: ['96px', '128px'],
  },

  layout: {
    viewport: {
      portrait: { width: 1080, height: 1920 },
      landscape: { width: 1920, height: 1080 },
    },
    safeZones: {
      top: '40px',
      right: '40px',
      bottom: '80px',
      left: '40px',
    },
    grid: {
      columns: 12,
      gutter: '24px',
      maxWidth: '720px',
    },
  },

  shadows: {
    level1: '0 1px 3px rgba(0,0,0,0.08)',
    level2: '0 4px 12px rgba(0,0,0,0.12)',
    level3: '0 8px 24px rgba(0,0,0,0.16)',
    level4: '0 16px 48px rgba(0,0,0,0.20)',
  },

  borderRadius: {
    small: '8px',
    medium: '16px',
    large: '24px',
    pill: '9999px',
  },

  motion: {
    timing: {
      instant: '0ms',
      micro: '100ms',
      fast: '200ms',
      standard: '300ms',
      slow: '500ms',
      ambient: '3000-8000ms',
    },
    easing: {
      easeOutExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
      easeInOutQuint: 'cubic-bezier(0.86, 0, 0.07, 1)',
      spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      linear: 'linear',
    },
  },

  touch: {
    minimum: '48px',
    recommended: '56px',
    critical: '64px',
    spacing: '8px',
  },
}

export type DesignTokens = typeof KIOSK_DESIGN_TOKENS

export function useDesignSystem() {
  const tokens = KIOSK_DESIGN_TOKENS

  function getTouchTargetSize(importance: 'minimum' | 'recommended' | 'critical' = 'minimum') {
    const sizes = {
      minimum: tokens.touch.minimum,
      recommended: tokens.touch.recommended,
      critical: tokens.touch.critical,
    }
    return sizes[importance]
  }

  function getShadow(level: 1 | 2 | 3 | 4) {
    const shadows = {
      1: tokens.shadows.level1,
      2: tokens.shadows.level2,
      3: tokens.shadows.level3,
      4: tokens.shadows.level4,
    }
    return shadows[level]
  }

  function getBorderRadius(size: 'small' | 'medium' | 'large' | 'pill') {
    return tokens.borderRadius[size]
  }

  function getSpacing(size: 'micro' | 'small' | 'medium' | 'large' | 'xlarge') {
    const spacingMap = {
      micro: tokens.spacing.micro,
      small: tokens.spacing.small,
      medium: tokens.spacing.medium,
      large: tokens.spacing.large,
      xlarge: tokens.spacing.xlarge,
    }
    return spacingMap[size]
  }

  function getTiming(speed: 'instant' | 'micro' | 'fast' | 'standard' | 'slow') {
    return tokens.motion.timing[speed]
  }

  function getEasing(type: 'easeOutExpo' | 'easeInOutQuint' | 'spring' | 'linear') {
    return tokens.motion.easing[type]
  }

  return {
    tokens,
    getTouchTargetSize,
    getShadow,
    getBorderRadius,
    getSpacing,
    getTiming,
    getEasing,
  }
}

export default useDesignSystem
