import React, { useRef, useState, useCallback } from 'react'
import { triggerHaptic } from '../../utils/touchPreferences'
import { usePointerCleanup } from './usePointerCleanup'

export interface JoystickDirection {
  up: boolean
  down: boolean
  left: boolean
  right: boolean
}

export interface FloatingJoystickProps {
  onDirectionChange: (dir: JoystickDirection) => void
  deadZone?: number
  maxRadius?: number
  baseOpacity?: number
  className?: string
  ariaLabel?: string
}

export function FloatingJoystick({
  onDirectionChange,
  deadZone = 12,
  maxRadius = 44,
  baseOpacity = 0.65,
  className = '',
  ariaLabel = 'Floating Joystick',
}: FloatingJoystickProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const activePointerIdRef = useRef<number | null>(null)

  const [active, setActive] = useState(false)
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null)
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 })

  const currentDirRef = useRef<JoystickDirection>({
    up: false,
    down: false,
    left: false,
    right: false,
  })

  const release = useCallback(() => {
    activePointerIdRef.current = null
    setActive(false)
    setOrigin(null)
    setKnobOffset({ x: 0, y: 0 })

    if (
      currentDirRef.current.up ||
      currentDirRef.current.down ||
      currentDirRef.current.left ||
      currentDirRef.current.right
    ) {
      currentDirRef.current = { up: false, down: false, left: false, right: false }
      onDirectionChange(currentDirRef.current)
    }
  }, [onDirectionChange])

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

    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const touchX = e.clientX - rect.left
    const touchY = e.clientY - rect.top

    setOrigin({ x: touchX, y: touchY })
    setKnobOffset({ x: 0, y: 0 })
    setActive(true)
    triggerHaptic('light', 100)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId || !origin || !containerRef.current) return
    e.preventDefault()
    e.stopPropagation()

    const rect = containerRef.current.getBoundingClientRect()
    const currentX = e.clientX - rect.left
    const currentY = e.clientY - rect.top

    const dx = currentX - origin.x
    const dy = currentY - origin.y
    const dist = Math.hypot(dx, dy)

    // Visual knob offset clamped to maxRadius
    let clampedX = dx
    let clampedY = dy
    if (dist > maxRadius) {
      const scale = maxRadius / dist
      clampedX = dx * scale
      clampedY = dy * scale
    }
    setKnobOffset({ x: clampedX, y: clampedY })

    // Dead zone check
    let nextDir: JoystickDirection = { up: false, down: false, left: false, right: false }
    if (dist >= deadZone) {
      const nx = dx / dist
      const ny = dy / dist

      // 8-directional resolution with 0.38 threshold (~22.5 deg)
      nextDir = {
        left: nx < -0.38,
        right: nx > 0.38,
        up: ny < -0.38,
        down: ny > 0.38,
      }
    }

    if (
      nextDir.up !== currentDirRef.current.up ||
      nextDir.down !== currentDirRef.current.down ||
      nextDir.left !== currentDirRef.current.left ||
      nextDir.right !== currentDirRef.current.right
    ) {
      currentDirRef.current = nextDir
      onDirectionChange(nextDir)
    }
  }

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current === e.pointerId) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId)
        }
      } catch {
        // Safe release
      }
      release()
    }
  }

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      role="group"
      aria-label={ariaLabel}
      style={{
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
      className={`relative w-44 sm:w-52 h-44 sm:h-52 select-none touch-none ${className}`}
    >
      {/* Resting Guide Ring when not active */}
      {!active && (
        <div
          style={{ opacity: baseOpacity * 0.45 }}
          className="absolute inset-0 m-auto w-24 h-24 rounded-full border border-dashed border-white/20 bg-slate-900/20 backdrop-blur-xs flex items-center justify-center pointer-events-none transition-opacity"
        >
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-white/30" />
          </div>
        </div>
      )}

      {/* Floating Joystick Base and Thumb Knob (appears directly under touch point) */}
      {active && origin && (
        <div
          style={{
            left: origin.x,
            top: origin.y,
            opacity: baseOpacity,
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20"
        >
          {/* Base Ring */}
          <div className="w-28 h-28 -translate-x-1/2 -translate-y-1/2 absolute left-0 top-0 rounded-full bg-slate-950/70 border-2 border-cyan-400/40 backdrop-blur-md shadow-[0_0_25px_rgba(6,182,212,0.3)] flex items-center justify-center">
            {/* Crosshairs */}
            <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 h-[1px] bg-cyan-400/20" />
            <div className="absolute inset-y-3 left-1/2 -translate-x-1/2 w-[1px] bg-cyan-400/20" />
          </div>

          {/* Floating Knob */}
          <div
            style={{
              transform: `translate(calc(-50% + ${knobOffset.x}px), calc(-50% + ${knobOffset.y}px))`,
            }}
            className="absolute left-0 top-0 w-14 h-14 rounded-full bg-gradient-to-b from-cyan-400 to-cyan-600 border-2 border-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.8)] flex items-center justify-center"
          >
            <div className="w-4 h-4 rounded-full bg-white/40 shadow-inner" />
          </div>
        </div>
      )}
    </div>
  )
}
