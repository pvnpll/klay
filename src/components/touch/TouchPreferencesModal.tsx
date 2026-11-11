import { X, Sliders, Smartphone, Eye, Vibrate } from 'lucide-react'
import { useTouchPreferences } from '../../utils/useTouchPreferences'

export interface TouchPreferencesModalProps {
  isOpen: boolean
  onClose: () => void
}

export function TouchPreferencesModal({ isOpen, onClose }: TouchPreferencesModalProps) {
  const { preferences, updatePreferences, resetPreferences } = useTouchPreferences()

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none touch-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-slate-900/95 border border-slate-700 rounded-3xl p-5 text-slate-100 shadow-2xl animate-pop-in"
        onClick={(e) => e.stopPropagation()}
        style={{ touchAction: 'auto' }}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sliders size={18} className="text-amber-400" />
            <h2 className="text-sm font-black font-mono tracking-wider uppercase text-slate-100">
              Touch Controls
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="py-4 space-y-4">
          {/* Handedness */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-800/50 border border-slate-700/60">
            <div className="flex items-center gap-2.5">
              <Smartphone size={18} className="text-sky-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-200">Layout Side</div>
                <div className="text-[11px] text-slate-400">
                  {preferences.leftHanded ? 'Left-handed (actions on left)' : 'Right-handed (standard)'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updatePreferences({ leftHanded: !preferences.leftHanded })}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                preferences.leftHanded
                  ? 'bg-sky-500/20 text-sky-300 border-sky-400/50 shadow-[0_0_12px_rgba(56,189,248,0.3)]'
                  : 'bg-slate-700 text-slate-300 border-slate-600'
              }`}
            >
              {preferences.leftHanded ? 'Left-Handed' : 'Right-Handed'}
            </button>
          </div>

          {/* Opacity */}
          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/60 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye size={18} className="text-emerald-400" />
                <span className="text-xs font-bold text-slate-200">Control Visibility</span>
              </div>
              <span className="text-[11px] font-mono text-emerald-300 uppercase">
                {preferences.opacity}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['low', 'default', 'high'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updatePreferences({ opacity: mode })}
                  className={`py-1.5 rounded-xl text-[11px] font-bold capitalize transition-all border ${
                    preferences.opacity === mode
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50 shadow-[0_0_10px_rgba(52,211,153,0.3)]'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {mode === 'low' ? 'Subtle' : mode === 'default' ? 'Standard' : 'Prominent'}
                </button>
              ))}
            </div>
          </div>

          {/* Haptics */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-800/50 border border-slate-700/60">
            <div className="flex items-center gap-2.5">
              <Vibrate size={18} className="text-amber-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-200">Haptic Feedback</div>
                <div className="text-[11px] text-slate-400">Vibrate lightly on button tap</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updatePreferences({ haptics: !preferences.haptics })}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                preferences.haptics
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/50 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                  : 'bg-slate-700 text-slate-400 border-slate-600'
              }`}
            >
              {preferences.haptics ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={resetPreferences}
            className="text-[11px] text-slate-400 hover:text-slate-200 underline font-mono cursor-pointer"
          >
            Reset to Defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black hover:bg-amber-300 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
