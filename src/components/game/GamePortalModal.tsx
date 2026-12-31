import {useEffect} from 'react';
import {createPortal} from 'react-dom';
import {motion, useReducedMotion} from 'motion/react';
import {ArrowLeft, Gamepad2, X} from 'lucide-react';

interface GamePortalModalProps {
  onClose: () => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function GamePortalModal({onClose}: GamePortalModalProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Game viewport"
      initial={prefersReducedMotion ? false : {opacity: 0}}
      animate={{opacity: 1}}
      transition={{duration: prefersReducedMotion ? 0 : 0.2, ease: EASE_OUT}}
      className="fixed inset-0 z-[10000] flex flex-col bg-[#0F172A] text-[#F7F4EE]"
    >
      {/* Minimal top bar */}
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[10px] border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-[#F7F4EE] transition-colors duration-150 hover:border-[var(--color-amber)]/60 hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)] sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
          <span>Back to Projects</span>
        </button>

        <span className="font-mono text-xs font-medium tracking-[0.08em] text-white/60 uppercase">
          New Game Shell
        </span>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close game"
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border border-white/15 bg-white/[0.04] text-[#F7F4EE] transition-colors duration-150 hover:border-[var(--color-amber)]/60 hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)]"
        >
          <X className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
        </button>
      </header>

      {/* Blank fullscreen stage ready for the new game */}
      <main className="relative flex flex-1 items-center justify-center overflow-hidden p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <motion.div
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="relative z-10 flex max-w-md flex-col items-center text-center"
        >
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05] text-[var(--color-amber)]">
            <Gamepad2 className="h-7 w-7" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#FAF8F3] sm:text-3xl">
            Game Viewport Ready
          </h1>
          <p className="mt-2.5 text-sm leading-[1.7] text-white/65 sm:text-[15px]">
            This fullscreen shell is clean and ready for the new game. Press{' '}
            <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-xs text-white/85">
              Esc
            </kbd>{' '}
            or click Back to return to Projects.
          </p>
        </motion.div>
      </main>
    </motion.div>,
    document.body,
  );
}
