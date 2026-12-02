import {AnimatePresence, motion} from 'motion/react';
import {Rocket, X} from 'lucide-react';
import {GDD_HIGHLIGHTS} from './projectsData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

interface VoidModalProps {
  mode: 'gdd' | 'launch' | null;
  onClose: () => void;
  onSwitchMode: (mode: 'gdd' | 'launch') => void;
}

export function VoidModal({mode, onClose, onSwitchMode}: VoidModalProps) {
  return (
    <AnimatePresence>
      {mode && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.2}}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B16]/75 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{opacity: 0, y: 16, scale: 0.97}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 12, scale: 0.97}}
            transition={{duration: 0.25, ease: EASE_OUT_CUBIC}}
            role="dialog"
            aria-modal="true"
            className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0B1528] p-6 text-[#F7F4EE] shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close dialog"
              onClick={onClose}
              className="absolute top-4 right-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/75 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {mode === 'gdd' ? (
              <div>
                <span className="font-mono text-xs tracking-[0.08em] text-[var(--color-amber)] uppercase">
                  Design Document • v0.2 Front-End Concept
                </span>
                <h3 className="mt-2 font-[var(--font-display)] text-2xl font-bold text-white">
                  Echoes of the Void
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  Summary of the approved front-end opening experience, main menu visual
                  composition, and in-game interface architecture.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {GDD_HIGHLIGHTS.map((item) => (
                    <div
                      key={item.code}
                      className="rounded-xl border border-white/10 bg-white/[0.04] p-4"
                    >
                      <span className="font-mono text-xs text-[var(--color-amber)]">
                        {item.code}
                      </span>
                      <h4 className="mt-1 text-sm font-bold text-white">{item.title}</h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                        {item.summary}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex justify-end gap-3 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="cursor-pointer rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center sm:text-left">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-amber)]/35 bg-[var(--color-amber)]/10 px-3 py-1 font-mono text-[11px] text-[var(--color-amber)]">
                  <Rocket className="h-3.5 w-3.5" />
                  <span>PRE-LAUNCH HANGAR • PHASE 02 NEXT</span>
                </div>

                <h3 className="mt-3 font-[var(--font-display)] text-2xl font-bold text-white">
                  Echoes of the Void — Launch Sequence
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  This <strong className="text-white">LAUNCH</strong> gateway is ready and wired!
                  In the next build phase, pressing this button will trigger the full-screen 3D
                  Loading Screen, ambient space audio, and the Three.js orbital Main Menu.
                </p>

                <div className="mt-5 rounded-xl border border-white/10 bg-black/30 p-4 text-left font-mono text-xs text-white/75">
                  <p className="text-[var(--color-amber)]">&gt; SYSTEM TELEMETRY CHECK:</p>
                  <p className="mt-1">[OK] Projects Gateway &amp; GDD v0.2</p>
                  <p>[OK] Three.js v0.187 Engine Installed</p>
                  <p className="text-white/50">[NEXT] Loading Screen + 3D Orbital Main Menu</p>
                </div>

                <div className="mt-6 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => onSwitchMode('gdd')}
                    className="cursor-pointer rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    View GDD v0.2
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="cursor-pointer rounded-lg bg-[var(--color-amber)] px-4 py-2 text-xs font-bold text-[var(--color-navy)] hover:bg-[var(--color-amber-hover)]"
                  >
                    Back to Projects
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
