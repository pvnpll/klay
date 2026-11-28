class KlaySoundEngine {
  private ctx: AudioContext | null = null

  private isMuted(): boolean {
    try {
      return localStorage.getItem('arcade-sound') !== 'on'
    } catch {
      return true
    }
  }

  private getCtx(): AudioContext | null {
    if (this.isMuted() || typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) this.ctx = new AudioCtx()
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  public playTick(freq = 640, duration = 0.045, volume = 0.06) {
    const ctx = this.getCtx()
    if (!ctx) return
    try {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, now)
      gain.gain.setValueAtTime(volume, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + duration)
    } catch { /* Optional sound */ }
  }

  public playChime(base = 523.25) {
    const ctx = this.getCtx()
    if (!ctx) return
    try {
      const now = ctx.currentTime
      ;[base, base * 1.25, base * 1.5].forEach((f, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const t = now + idx * 0.055
        osc.type = 'sine'
        osc.frequency.setValueAtTime(f, t)
        gain.gain.setValueAtTime(0.08, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(t)
        osc.stop(t + 0.15)
      })
    } catch { /* Optional sound */ }
  }

  public playBoom() {
    const ctx = this.getCtx()
    if (!ctx) return
    try {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(160, now)
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.45)
      gain.gain.setValueAtTime(0.2, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.5)
    } catch { /* Optional sound */ }
  }
}

export const klaySound = new KlaySoundEngine()
