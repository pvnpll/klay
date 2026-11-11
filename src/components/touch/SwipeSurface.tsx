import React, { useRef, useCallback } from 'react'
import { triggerHaptic } from '../../utils/touchPreferences'
import { usePointerCleanup } from './usePointerCleanup'

export interface SwipeSurfaceProps {
  onSwipe: (direction: 'up' | 'down' | 'left' | 'right') => void
  onTap?: () => void
  edgeFlash?: 'up' | 'down' | 'left' | 'right' | null
  minSwipeDistance?: number
  children: React.ReactNode
  className?: string
  style?: React.CSSProperties
}

export function SwipeSurface({
  onSwipe,
  onTap,
  edgeFlash,
  minSwipeDistance = 18,
  children,
  className = '',
  style,
}: SwipeSurfaceProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const activePointerIdRef = useRef<number | null>(null)
  const startPosRef = useRef<{ x: number; y: number } | null>(null)
  const hasSwipedRef = useRef(false)
  const downTimeRef = useRef<number>(0)

  const release = useCallback(() => {
    activePointerIdRef.current = null
    startPosRef.current = null
    hasSwipedRef.current = false
  }, [])

  usePointerCleanup(release)

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()

    try {
      e.currentTarget.setPointerCapture(e.pointerId)
      activePointerIdRef.current = e.pointerId
    } catch {
      activePointerIdRef.current = e.pointerId
    }

    startPosRef.current = { x: e.clientX, y: e.clientY }
    hasSwipedRef.current = false
    downTimeRef.current = Date.now()
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId || !startPosRef.current) return
    if (hasSwipedRef.current) return

    e.preventDefault()
    e.stopPropagation()

    const dx = e.clientX - startPosRef.current.x
    const dy = e.clientY - startPosRef.current.y
    const absDx = Math.abs(dx)
    const absDy = Math.abs(dy)
    const dist = Math.hypot(dx, dy)

    if (dist >= minSwipeDistance) {
      hasSwipedRef.current = true

      let direction: 'up' | 'down' | 'left' | 'right'
      if (absDx > absDy) {
        direction = dx > 0 ? 'right' : 'left'
      } else {
        direction = dy > 0 ? 'down' : 'up'
      }

      triggerHaptic('light', 80)
      onSwipe(direction)
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    } catch {
      // Safe release
    }

    if (!hasSwipedRef.current && startPosRef.current) {
      const dx = e.clientX - startPosRef.current.x
      const dy = e.clientY - startPosRef.current.y
      const dist = Math.hypot(dx, dy)
      const duration = Date.now() - downTimeRef.current

      // Tap detection (under 350ms and moved less than 12px)
      if (duration < 350 && dist < 12) {
        onTap?.()
      }
    }

    release()
  }

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current === e.pointerId) {
      release()
    }
  }

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      role="application"
      aria-label="Swipe gesture play surface"
      style={{
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        ...style,
      }}
      className={`relative touch-none select-none ${className}`}
    >
      {children}

      {/* Subtle edge flash feedback on accepted turns */}
      {edgeFlash === 'up' && (
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-b from-lime-400 to-transparent pointer-events-none animate-pulse z-30" />
      )}
      {edgeFlash === 'down' && (
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-t from-lime-400 to-transparent pointer-events-none animate-pulse z-30" />
      )}
      {edgeFlash === 'left' && (
        <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-r from-lime-400 to-transparent pointer-events-none animate-pulse z-30" />
      )}
      {edgeFlash === 'right' && (
        <div className="absolute inset-y-0 right-0 w-1.5 bg-gradient-to-l from-lime-400 to-transparent pointer-events-none animate-pulse z-30" />
      )}
    </div>
  )
}
