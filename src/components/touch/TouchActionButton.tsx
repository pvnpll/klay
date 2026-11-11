import React, { useRef, useState, useCallback, useEffect } from 'react'
import { triggerHaptic } from '../../utils/touchPreferences'
import { usePointerCleanup } from './usePointerCleanup'

export interface TouchActionButtonProps {
  label: string
  sublabel?: string
  color?: 'amber' | 'emerald' | 'red' | 'cyan' | 'blue'
  onPressStart: () => void
  onPressEnd?: () => void
  baseOpacity?: number
  idleFade?: boolean
  className?: string
  ariaLabel?: string
}

export function TouchActionButton({
  label,
  sublabel,
  color = 'amber',
  onPressStart,
  onPressEnd,
  baseOpacity = 0.65,
  idleFade = true,
  className = '',
  ariaLabel,
}: TouchActionButtonProps) {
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
      onPressEnd?.()
      resetIdleTimer()
    }
  }, [onPressEnd, resetIdleTimer])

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
    triggerHaptic('tap', 100)
    onPressStart()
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
      case 'red':
        return isPressed
          ? 'bg-rose-500 text-white border-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.9)] scale-[0.93]'
          : 'bg-rose-950/60 text-rose-200 border-rose-500/50 shadow-[0_8px_24px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.25)]'
      case 'emerald':
        return isPressed
          ? 'bg-emerald-400 text-slate-950 border-emerald-200 shadow-[0_0_20px_rgba(52,211,153,0.9)] scale-[0.93]'
          : 'bg-emerald-950/60 text-emerald-200 border-emerald-500/50 shadow-[0_8px_24px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.25)]'
      case 'cyan':
        return isPressed
          ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.9)] scale-[0.93]'
          : 'bg-cyan-950/60 text-cyan-200 border-cyan-500/50 shadow-[0_8px_24px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.25)]'
      case 'blue':
        return isPressed
          ? 'bg-sky-400 text-slate-950 border-sky-200 shadow-[0_0_20px_rgba(56,189,248,0.9)] scale-[0.93]'
          : 'bg-sky-950/60 text-sky-200 border-sky-500/50 shadow-[0_8px_24px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.25)]'
      case 'amber':
      default:
        return isPressed
          ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.9)] scale-[0.93]'
          : 'bg-amber-950/60 text-amber-200 border-amber-500/50 shadow-[0_8px_24px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.25)]'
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
      className={`w-20 h-20 sm:w-21 sm:h-21 rounded-full backdrop-blur-md border-2 flex flex-col items-center justify-center select-none touch-none cursor-pointer ${getColorStyles()} ${className}`}
    >
      <span className="text-xl sm:text-2xl font-black font-mono leading-none tracking-tight">{label}</span>
      {sublabel && (
        <span className="text-[10px] font-black uppercase tracking-wider leading-none mt-1 opacity-90">
          {sublabel}
        </span>
      )}
    </button>
  )
}
