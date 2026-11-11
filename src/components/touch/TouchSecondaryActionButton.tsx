import React, { useRef, useState, useCallback, useEffect } from 'react'
import { triggerHaptic } from '../../utils/touchPreferences'
import { usePointerCleanup } from './usePointerCleanup'

export interface TouchSecondaryActionButtonProps {
  label: string
  sublabel?: string
  color?: 'cyan' | 'purple' | 'amber' | 'blue'
  onTrigger: () => void
  baseOpacity?: number
  idleFade?: boolean
  className?: string
  ariaLabel?: string
}

export function TouchSecondaryActionButton({
  label,
  sublabel,
  color = 'cyan',
  onTrigger,
  baseOpacity = 0.65,
  idleFade = true,
  className = '',
  ariaLabel,
}: TouchSecondaryActionButtonProps) {
  const activePointerIdRef = useRef<number | null>(null)
  const [isPressed, setIsPressed] = useState(false)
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

  const release = useCallback(() => {
    if (activePointerIdRef.current !== null) {
      activePointerIdRef.current = null
      setIsPressed(false)
      resetIdleTimer()
    }
  }, [resetIdleTimer])

  usePointerCleanup(release)

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    resetIdleTimer()

    try {
      e.currentTarget.setPointerCapture(e.pointerId)
      activePointerIdRef.current = e.pointerId
    } catch {
      activePointerIdRef.current = e.pointerId
    }

    setIsPressed(true)
    triggerHaptic('medium', 120)
    // One-shot execution on distinct press
    onTrigger()
  }

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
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

  const getColorStyles = () => {
    switch (color) {
      case 'purple':
        return isPressed
          ? 'bg-purple-500 text-white border-purple-200 shadow-[0_0_16px_rgba(168,85,247,0.8)] scale-[0.92]'
          : 'bg-purple-950/60 text-purple-200 border-purple-500/50 shadow-[0_6px_18px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)]'
      case 'amber':
        return isPressed
          ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.8)] scale-[0.92]'
          : 'bg-amber-950/60 text-amber-200 border-amber-500/50 shadow-[0_6px_18px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)]'
      case 'blue':
        return isPressed
          ? 'bg-sky-400 text-slate-950 border-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.8)] scale-[0.92]'
          : 'bg-sky-950/60 text-sky-200 border-sky-500/50 shadow-[0_6px_18px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)]'
      case 'cyan':
      default:
        return isPressed
          ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.8)] scale-[0.92]'
          : 'bg-cyan-950/60 text-cyan-200 border-cyan-500/50 shadow-[0_6px_18px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)]'
    }
  }

  const computedOpacity = isIdle ? Math.max(0.25, baseOpacity * 0.45) : baseOpacity

  return (
    <button
      type="button"
      aria-label={ariaLabel || `${label} ${sublabel || ''}`}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        opacity: computedOpacity,
        transition: 'opacity 0.3s ease, transform 0.1s ease',
      }}
      className={`w-15 h-15 sm:w-16 sm:h-16 rounded-full backdrop-blur-md border-2 flex flex-col items-center justify-center select-none touch-none cursor-pointer ${getColorStyles()} ${className}`}
    >
      <span className="text-base font-black font-mono leading-none tracking-tight">{label}</span>
      {sublabel && (
        <span className="text-[9px] font-black uppercase tracking-wider leading-none mt-0.5 opacity-90">
          {sublabel}
        </span>
      )}
    </button>
  )
}
