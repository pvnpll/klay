import { useEffect } from 'react'

/**
 * Hook that triggers a cleanup callback whenever the browser window blurs,
 * the tab is hidden (visibilitychange), or the component unmounts.
 * Ensures active touch/pointer inputs are released immediately without sticking.
 */
export function usePointerCleanup(onReleaseAll: () => void) {
  useEffect(() => {
    const handleBlur = () => {
      onReleaseAll()
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        onReleaseAll()
      }
    }

    window.addEventListener('blur', handleBlur)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.removeEventListener('blur', handleBlur)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      onReleaseAll()
    }
  }, [onReleaseAll])
}
