import { useState, useEffect, useCallback } from 'react'
import {
  type TouchPreferences,
  DEFAULT_TOUCH_PREFERENCES,
  getTouchPreferences,
  saveTouchPreferences,
} from './touchPreferences'

export function useTouchPreferences() {
  const [preferences, setPreferences] = useState<TouchPreferences>(() => getTouchPreferences())

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'klay_touch_preferences') {
        setPreferences(getTouchPreferences())
      }
    }
    const handleCustom = (e: Event) => {
      const detail = (e as CustomEvent<TouchPreferences>).detail
      if (detail) {
        setPreferences(detail)
      } else {
        setPreferences(getTouchPreferences())
      }
    }

    window.addEventListener('storage', handleStorage)
    window.addEventListener('klay_touch_preferences_changed', handleCustom)
    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('klay_touch_preferences_changed', handleCustom)
    }
  }, [])

  const updatePreferences = useCallback((changes: Partial<TouchPreferences>) => {
    const updated = saveTouchPreferences(changes)
    setPreferences(updated)
  }, [])

  const resetPreferences = useCallback(() => {
    const updated = saveTouchPreferences(DEFAULT_TOUCH_PREFERENCES)
    setPreferences(updated)
  }, [])

  return {
    preferences,
    updatePreferences,
    resetPreferences,
  }
}
