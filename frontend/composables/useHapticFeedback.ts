/**
 * Haptic Feedback Composable
 * Provides tactile feedback matching the McDonald's motion design system
 */

export type HapticPattern = 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning'

const HAPTIC_PATTERNS: Record<HapticPattern, number | number[]> = {
  light: 15,
  medium: 35,
  heavy: 50,
  success: [30, 50, 30],
  error: [50, 100, 50],
  warning: [20, 100, 20],
}

export function useHapticFeedback() {
  function vibrate(pattern: HapticPattern | number | number[]) {
    if (!import.meta.client) return
    
    if (!('vibrate' in navigator)) {
      console.warn('Haptic feedback not supported on this device')
      return
    }

    const vibrationPattern = typeof pattern === 'string' ? HAPTIC_PATTERNS[pattern] : pattern
    
    try {
      navigator.vibrate(vibrationPattern)
    } catch {
      // Silently fail if vibration is not allowed
    }
  }

  function selectionChanged() {
    vibrate('light')
  }

  function actionCompleted() {
    vibrate('medium')
  }

  function criticalAction() {
    vibrate('heavy')
  }

  function success() {
    vibrate('success')
  }

  function error() {
    vibrate('error')
  }

  function warning() {
    vibrate('warning')
  }

  /**
   * Trigger haptic feedback for button press
   */
  function onButtonPress(importance: 'primary' | 'secondary' | 'danger' = 'primary') {
    switch (importance) {
      case 'danger':
        vibrate('heavy')
        break
      case 'primary':
        vibrate('medium')
        break
      case 'secondary':
        vibrate('light')
        break
    }
  }

  /**
   * Trigger haptic feedback for add to cart
   */
  function onAddToCart() {
    vibrate('medium')
  }

  /**
   * Trigger haptic feedback for successful order
   */
  function onOrderSuccess() {
    vibrate('success')
  }

  /**
   * Trigger haptic feedback for error
   */
  function onError() {
    vibrate('error')
  }

  return {
    vibrate,
    selectionChanged,
    actionCompleted,
    criticalAction,
    success,
    error: error,
    warning,
    onButtonPress,
    onAddToCart,
    onOrderSuccess,
    onError,
  }
}

export default useHapticFeedback
