import {useEffect, useRef, useState} from 'react';
import {motion} from 'motion/react';

const LOADING_TIPS = [
  'TIP: Use Photo Mode to capture planetary horizons without HUD interference.',
  'TELEMETRY: Approach planets closely to unlock full atmospheric scan data.',
  'NAVIGATION: Switch between Cockpit, Third-Person, and Free Camera anytime.',
  'SYSTEMS: Adjust render quality & starfield density in Systems > Graphics.',
] as const;

const TELEMETRY_STAGES = [
  {threshold: 0, label: 'INITIALIZING DEEP SPACE RENDERER...'},
  {threshold: 28, label: 'LOADING PLANETARY & ATMOSPHERE SHADERS...'},
  {threshold: 58, label: 'CALIBRATING ORBITAL TELEMETRY & STARFIELD...'},
  {threshold: 85, label: 'PREPARING MAIN MENU SEQUENCE...'},
  {threshold: 100, label: 'SYSTEM READY • ENTERING ORBIT'},
] as const;

interface VoidLoadingScreenProps {
  progress: number;
}

export function VoidLoadingScreen({progress}: VoidLoadingScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % LOADING_TIPS.length);
    }, 2800);
    return () => window.clearInterval(interval);
  }, []);

  // Lightweight 60fps starfield drift on pure black canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({length: 110}, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.5 + 0.4,
      speed: Math.random() * 0.55 + 0.15,
      alpha: Math.random() * 0.65 + 0.25,
    }));

    const render = () => {
      ctx.fillStyle = '#03060C';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (const s of stars) {
        s.x -= s.speed;
        if (s.x < 0) {
          s.x = canvas.width;
          s.y = Math.random() * canvas.height;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
        ctx.fill();
      }
      animId = window.requestAnimationFrame(render);
    };
    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const clamped = Math.min(100, Math.max(0, Math.round(progress)));
  const currentStage =
    [...TELEMETRY_STAGES].reverse().find((s) => clamped >= s.threshold) ??
    TELEMETRY_STAGES[0];

  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.7, ease: 'easeInOut'}}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#03060C] px-6 py-8 text-white sm:px-12 sm:py-12"
    >
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(56,189,248,0.08)_0%,rgba(255,176,32,0.03)_35%,transparent_70%)]"
      />

      {/* Top System Header */}
      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] tracking-[0.14em] text-white/45">
        <span>EOV // BOOT SEQUENCE v0.2</span>
        <span>DEEP SPACE TELEMETRY</span>
      </div>

      {/* Center Logo + Passing Starship Animation */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        <motion.p
          initial={{opacity: 0, letterSpacing: '0.35em'}}
          animate={{opacity: 0.75, letterSpacing: '0.26em'}}
          transition={{duration: 0.9}}
          className="font-mono text-[11px] text-[#FFB020] uppercase"
        >
          Interactive Space Exploration
        </motion.p>

        <motion.h1
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.8, delay: 0.15}}
          className="mt-3 font-[var(--font-display)] text-3xl font-bold tracking-[0.16em] text-white uppercase sm:text-5xl"
        >
          Echoes of the Void
        </motion.h1>

        <motion.p
          initial={{opacity: 0}}
          animate={{opacity: 0.6}}
          transition={{duration: 0.9, delay: 0.35}}
          className="mt-2.5 text-xs tracking-[0.12em] text-slate-300 uppercase sm:text-sm"
        >
          Explore the Unknown. Discover the Infinite.
        </motion.p>

        {/* Starship flyby lane */}
        <div className="relative mt-10 h-14 w-full overflow-hidden border-y border-white/10 bg-white/[0.02]">
          <motion.div
            initial={{x: '-25%'}}
            animate={{x: '115%'}}
            transition={{duration: 3.6, repeat: Infinity, ease: 'easeInOut'}}
            className="absolute top-1/2 flex -translate-y-1/2 items-center"
          >
            {/* Engine exhaust trail */}
            <div className="h-[2px] w-28 bg-gradient-to-r from-transparent via-sky-400/60 to-[#FFB020]" />
            <svg width="56" height="26" viewBox="0 0 92 44" fill="none" className="-ml-1">
              <ellipse cx="10" cy="24" rx="8" ry="3.5" fill="#FFB020" fillOpacity="0.85" />
              <path d="M14 23L34 15L72 19L86 23L70 28L32 30L14 23Z" fill="#E2E8F0" />
              <path d="M26 17L16 8L38 15L26 17Z" fill="#94A3B8" />
              <path d="M26 29L18 37L40 29L26 29Z" fill="#64748B" />
              <path d="M52 18.5C58 18 65 19.5 68 22L54 22.5L52 18.5Z" fill="#38BDF8" />
            </svg>
          </motion.div>
        </div>
      </div>

      {/* Bottom Progress & Tips */}
      <div className="relative z-10 mx-auto w-full max-w-2xl">
        <div className="mb-2 flex items-center justify-between font-mono text-[11px] tracking-[0.08em]">
          <span className="text-sky-300/90">{currentStage.label}</span>
          <span className="text-[#FFB020] tabular-nums">{clamped}%</span>
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full bg-gradient-to-r from-sky-400 via-[#FFB020] to-amber-300"
            animate={{width: `${clamped}%`}}
            transition={{duration: 0.25, ease: 'easeOut'}}
          />
        </div>

        <p className="mt-4 min-h-[2rem] text-center font-mono text-[11px] leading-relaxed text-white/50">
          {LOADING_TIPS[tipIndex]}
        </p>
      </div>
    </motion.div>
  );
}
