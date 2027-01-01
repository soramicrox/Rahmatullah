import {useEffect} from 'react';
import {X} from 'lucide-react';
import '../styles/projects/projects.css';

interface GameViewProps {
  onClose: () => void;
}

export function GameView({onClose}: GameViewProps) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      role="application"
      aria-label="Game viewport"
      className="game-landscape-shell fixed inset-0 z-[10000] overflow-hidden bg-[#0A0E13] text-[#F3EEE2] select-none touch-none"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close game view"
        className="absolute top-3 right-3 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/50 text-white/85 backdrop-blur-sm transition-colors duration-150 hover:border-white/45 hover:bg-black/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)]"
      >
        <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </button>

      <div className="flex h-full w-full items-center justify-center p-6">
        <p className="font-mono text-xs tracking-[0.18em] text-white/35 uppercase">
          Game Space Ready
        </p>
      </div>
    </div>
  );
}
