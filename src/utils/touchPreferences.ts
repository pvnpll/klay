export interface TouchPreferences {
  leftHanded: boolean
  opacity: 'default' | 'high' | 'low'
  haptics: boolean
  joystickDeadZone: number
}

const STORAGE_KEY = 'klay_touch_preferences'

export const DEFAULT_TOUCH_PREFERENCES: TouchPreferences = {
  leftHanded: false,
  opacity: 'default',
  haptics: true,
  joystickDeadZone: 12,
}

export function getTouchPreferences(): TouchPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_TOUCH_PREFERENCES }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_TOUCH_PREFERENCES }
    const parsed = JSON.parse(raw)
    return {
      leftHanded: typeof parsed.leftHanded === 'boolean' ? parsed.leftHanded : DEFAULT_TOUCH_PREFERENCES.leftHanded,
      opacity: ['default', 'high', 'low'].includes(parsed.opacity) ? parsed.opacity : DEFAULT_TOUCH_PREFERENCES.opacity,
      haptics: typeof parsed.haptics === 'boolean' ? parsed.haptics : DEFAULT_TOUCH_PREFERENCES.haptics,
      joystickDeadZone: typeof parsed.joystickDeadZone === 'number' && parsed.joystickDeadZone >= 4 && parsed.joystickDeadZone <= 30
        ? parsed.joystickDeadZone
        : DEFAULT_TOUCH_PREFERENCES.joystickDeadZone,
    }
  } catch {
    return { ...DEFAULT_TOUCH_PREFERENCES }
  }
}

export function saveTouchPreferences(prefs: Partial<TouchPreferences>): TouchPreferences {
  const current = getTouchPreferences()
  const updated: TouchPreferences = {
    ...current,
    ...prefs,
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('klay_touch_preferences_changed', { detail: updated }))
  } catch {
    // Ignore localStorage write errors (e.g. private mode quota)
  }
  return updated
}

/**
 * Trigger restrained, non-continuous haptic feedback if enabled in preferences
 */
let lastHapticTime = 0
export function triggerHaptic(type: 'light' | 'medium' | 'tap' = 'light', throttleMs = 90) {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return
  const now = performance.now()
  if (now - lastHapticTime < throttleMs) return

  const prefs = getTouchPreferences()
  if (!prefs.haptics) return

  if (typeof navigator.vibrate === 'function') {
    try {
      lastHapticTime = now
      if (type === 'light') navigator.vibrate(8)
      else if (type === 'tap') navigator.vibrate(12)
      else if (type === 'medium') navigator.vibrate(18)
    } catch {
      // Ignore vibration error
    }
  }
}

/**
 * Helper to get opacity style value
 */
export function getOpacityValue(opacity: 'default' | 'high' | 'low'): number {
  switch (opacity) {
    case 'high':
      return 0.88
    case 'low':
      return 0.32
    case 'default':
    default:
      return 0.62
  }
}
