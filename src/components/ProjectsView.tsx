import {useEffect, useRef, useState} from 'react';
import {motion} from 'motion/react';
import {Rocket, Sparkles} from 'lucide-react';
import {SpaceEmulatorModal} from './space/SpaceEmulatorModal';
import {spaceAudio} from './space/spaceAudio';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

interface SpaceStar {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  speed: number;
  phase: number;
  tint: string;
  isBright: boolean;
}

export function ProjectsView() {
  const [isEmulatorOpen, setIsEmulatorOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tints = ['#ffffff', '#e0e7ff', '#ddd6fe', '#bfdbfe', '#fef3c7'];
    const stars: SpaceStar[] = Array.from({length: 380}, (_, idx) => {
      const isBright = idx % 14 === 0;
      const isMedium = !isBright && idx % 4 === 0;
      return {
        x: Math.random(),
        y: Math.random(),
        r: isBright
          ? 1.9 + Math.random() * 1.1
          : isMedium
            ? 1.1 + Math.random() * 0.7
            : 0.45 + Math.random() * 0.65,
        baseAlpha: isBright
          ? 0.75 + Math.random() * 0.25
          : isMedium
            ? 0.45 + Math.random() * 0.4
            : 0.2 + Math.random() * 0.45,
        speed: 0.0014 + Math.random() * 0.0036,
        phase: Math.random() * Math.PI * 2,
        tint: tints[idx % tints.length],
        isBright,
      };
    });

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
        // Smooth twinkling curve between dim and bright
        const wave = 0.5 + 0.5 * Math.sin(now * s.speed + s.phase);
        const alpha = s.baseAlpha * (0.25 + 0.75 * wave);
        const sx = s.x * w;
        const sy = s.y * h;

        if (s.isBright) {
          const glowR = s.r * (2.6 + wave * 1.4);
          const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          grad.addColorStop(0.4, `rgba(196, 181, 253, ${alpha * 0.45})`);
          grad.addColorStop(1, 'rgba(196, 181, 253, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r * (0.85 + 0.25 * wave), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <section
      aria-label="Welcome To The Space"
      className="relative flex min-h-[calc(100dvh-58px)] w-full flex-1 flex-col items-center justify-center overflow-hidden bg-[#040610] px-6 py-20 text-center text-white sm:min-h-screen sm:pt-28"
    >
      {/* Subtle Purple & Deep-Blue Nebula Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_22%_28%,rgba(88,28,135,0.28),transparent_54%),radial-gradient(ellipse_at_78%_32%,rgba(30,58,138,0.28),transparent_52%),radial-gradient(ellipse_at_52%_78%,rgba(40,1,138,0.32),transparent_56%)]"
      />

      {/* Full-Page Twinkling Starfield */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Centered Content */}
      <motion.div
        initial={{opacity: 0, y: 14}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
        className="relative z-10 mx-auto flex max-w-2xl flex-col items-center text-center"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/35 bg-violet-950/50 px-4 py-1.5 text-xs font-semibold tracking-[0.12em] text-violet-200 uppercase backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>INTERACTIVE PHYSICS SIMULATOR</span>
        </div>

        <h1 className="mt-6 font-[var(--font-display)] text-[clamp(2.4rem,5.5vw,4.25rem)] font-bold leading-[1.08] tracking-[-0.025em] text-white text-balance">
          Welcome To The Space
        </h1>

        <p className="mt-5 max-w-[52ch] text-base leading-[1.7] text-slate-300 sm:text-lg">
          Jelajahi keindahan galaksi! Lihat bintang, nebula, dan gugus bintang di ruang
          angkasa yang luas.
        </p>

        <div className="mt-9">
          <button
            type="button"
            onClick={() => {
              spaceAudio.initAndEnter();
              setIsEmulatorOpen(true);
            }}
            className="inline-flex min-h-[54px] cursor-pointer items-center justify-center gap-3 rounded-2xl bg-[#28018a] px-8 py-3.5 text-sm font-bold tracking-wide text-white shadow-[0_0_38px_rgba(124,58,237,0.5)] ring-1 ring-violet-400/55 transition-all duration-[250ms] ease-out hover:scale-[1.02] hover:bg-[#3b07bd] sm:text-base"
          >
            <Rocket className="h-5 w-5 text-amber-300" strokeWidth={2} />
            <span>ENTER / MASUK KE SPACE</span>
          </button>
        </div>
      </motion.div>

      {isEmulatorOpen && (
        <SpaceEmulatorModal onClose={() => setIsEmulatorOpen(false)} />
      )}
    </section>
  );
}
