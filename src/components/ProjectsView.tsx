import {useEffect, useRef, useState} from 'react';
import {motion} from 'motion/react';
import {Rocket, Sparkles} from 'lucide-react';
import {SpaceEmulatorModal} from './space/SpaceEmulatorModal';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

interface CardStar {
  x: number;
  y: number;
  r: number;
  alpha: number;
  phase: number;
}

export function ProjectsView() {
  const [isEmulatorOpen, setIsEmulatorOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars: CardStar[] = Array.from({length: 140}, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.5,
      alpha: 0.3 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
    }));

    let animId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = 0.68 + 0.32 * Math.sin(now * 0.0018 + s.phase);
        ctx.fillStyle = `rgba(248, 250, 252, ${s.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
      <motion.section
        aria-label="Featured Project"
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
        className="pt-5 pb-16 sm:pt-28 sm:pb-24 lg:pt-32"
      >
        <div className="mb-7 max-w-2xl">
          <div aria-hidden="true" className="mb-5 h-[2px] w-10 bg-[#0f2447] sm:mb-8" />
          <h1 className="font-[var(--font-display)] text-[clamp(1.9rem,3.8vw,3rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#0f2447] text-balance">
            SPACE EMULATOR - Jelajahi Bima Sakti
          </h1>
        </div>

        {/* Single Large Dark Outer-Space Project Card */}
        <article className="relative overflow-hidden rounded-3xl border border-[#1e293b] bg-[#050816] px-6 py-14 text-white shadow-[0_24px_60px_rgba(15,36,71,0.22)] sm:px-12 sm:py-20 lg:px-16 lg:py-24">
          {/* Starfield Canvas */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* Cosmic Nebula Glow & Orbital Accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(124,58,237,0.32),transparent_48%),radial-gradient(circle_at_18%_82%,rgba(37,99,235,0.24),transparent_46%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -bottom-24 hidden h-96 w-96 rounded-full border border-violet-400/20 lg:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -bottom-12 hidden h-72 w-72 rounded-full border border-amber-300/15 lg:block"
          />

          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/35 bg-violet-950/50 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-violet-200 uppercase">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>Interactive Physics Simulator</span>
            </div>

            <h2 className="mt-6 font-[var(--font-display)] text-[clamp(2.2rem,5vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.025em] text-white text-balance">
              Welcome To The Space
            </h2>

            <p className="mt-5 max-w-[52ch] text-base leading-[1.7] text-slate-300 sm:text-lg">
              Simulator Tata Surya dan Galaksi Bima Sakti dengan fisika nyata. Tambah
              black hole, ledakkan planet, atur waktu.
            </p>

            <div className="mt-9">
              <button
                type="button"
                onClick={() => setIsEmulatorOpen(true)}
                className="inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-[#28018a] px-7 py-3.5 text-sm font-bold tracking-wide text-white shadow-[0_0_32px_rgba(124,58,237,0.45)] ring-1 ring-violet-400/50 transition-all duration-[250ms] ease-out hover:scale-[1.01] hover:bg-[#3b07bd] sm:w-auto sm:text-base"
              >
                <Rocket className="h-5 w-5 text-amber-300" strokeWidth={2} />
                <span>ENTER / MASUK KE SPACE</span>
              </button>
            </div>
          </div>
        </article>
      </motion.section>

      {isEmulatorOpen && (
        <SpaceEmulatorModal onClose={() => setIsEmulatorOpen(false)} />
      )}
    </div>
  );
}
