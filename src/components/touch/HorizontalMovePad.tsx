import React, { useRef, useState, useCallback, useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { triggerHaptic } from '../../utils/touchPreferences'
import { usePointerCleanup } from './usePointerCleanup'

export interface HorizontalMovePadProps {
  onChangeDirection: (dir: 'left' | 'right' | null) => void
  baseOpacity?: number
  idleFade?: boolean
  className?: string
}

export function HorizontalMovePad({
  onChangeDirection,
  baseOpacity = 0.65,
  idleFade = true,
  className = '',
}: HorizontalMovePadProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const activePointerIdRef = useRef<number | null>(null)
  const currentDirRef = useRef<'left' | 'right' | null>(null)
  const [activeDir, setActiveDir] = useState<'left' | 'right' | null>(null)
  const [isIdle, setIsIdle] = useState(false)
  const idleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const resetIdleTimer = useCallback(() => {
    setIsIdle(false)
    if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current)
    if (idleFade) {
      idleTimeoutRef.current = setTimeout(() => {
        if (activePointerIdRef.current === null) {
          setIsIdle(true)
        }
      }, 2000)
    }
  }, [idleFade])

  useEffect(() => {
    if (!idleFade) return
    idleTimeoutRef.current = setTimeout(() => {
      if (activePointerIdRef.current === null) {
        setIsIdle(true)
      }
    }, 2000)
    return () => {
      if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current)
    }
  }, [idleFade])

  const setDirection = useCallback(
    (dir: 'left' | 'right' | null) => {
      if (currentDirRef.current !== dir) {
        if (dir !== null && currentDirRef.current !== dir) {
          triggerHaptic('light', 80)
        }
        currentDirRef.current = dir
        setActiveDir(dir)
        onChangeDirection(dir)
      }
    },
    [onChangeDirection]
  )

  const release = useCallback(() => {
    activePointerIdRef.current = null
    setDirection(null)
    resetIdleTimer()
  }, [setDirection, resetIdleTimer])

  // Lifecycle blur/hide cleanup
  usePointerCleanup(release)

  const resolveDirectionFromX = (clientX: number): 'left' | 'right' | null => {
    if (!containerRef.current) return null
    const rect = containerRef.current.getBoundingClientRect()
    if (rect.width <= 0) return null
    const normX = (clientX - rect.left) / rect.width

    // Centre dead-zone between 38% and 62%
    if (normX < 0.40) return 'left'
    if (normX > 0.60) return 'right'
    return null
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    resetIdleTimer()

    try {
      e.currentTarget.setPointerCapture(e.pointerId)
      activePointerIdRef.current = e.pointerId
    } catch {
      // Continue if capture fails
      activePointerIdRef.current = e.pointerId
    }

    const dir = resolveDirectionFromX(e.clientX)
    setDirection(dir)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return
    e.preventDefault()
    e.stopPropagation()

    const dir = resolveDirectionFromX(e.clientX)
    setDirection(dir)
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

  const computedOpacity = isIdle ? Math.max(0.25, baseOpacity * 0.45) : baseOpacity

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
      aria-label="Horizontal movement pad"
      style={{
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        opacity: computedOpacity,
        transition: 'opacity 0.3s ease, transform 0.15s ease',
      }}
      className={`relative w-44 sm:w-48 h-16 sm:h-18 rounded-full bg-slate-900/60 backdrop-blur-md border border-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)] flex items-center justify-between px-3 select-none touch-none ${className}`}
    >
      {/* Left indicator zone */}
      <div
        className={`w-16 h-12 rounded-full flex items-center justify-center transition-all ${
          activeDir === 'left'
            ? 'bg-amber-400 text-slate-950 scale-95 shadow-[0_0_14px_rgba(251,191,36,0.8)]'
            : 'text-slate-300 hover:text-white'
        }`}
      >
        <ChevronLeft size={28} strokeWidth={3} />
      </div>

      {/* Center dead-zone marker */}
      <div className="w-1.5 h-6 rounded-full bg-white/20" />

      {/* Right indicator zone */}
      <div
        className={`w-16 h-12 rounded-full flex items-center justify-center transition-all ${
          activeDir === 'right'
            ? 'bg-amber-400 text-slate-950 scale-95 shadow-[0_0_14px_rgba(251,191,36,0.8)]'
            : 'text-slate-300 hover:text-white'
        }`}
      >
        <ChevronRight size={28} strokeWidth={3} />
      </div>
    </div>
  )
}
