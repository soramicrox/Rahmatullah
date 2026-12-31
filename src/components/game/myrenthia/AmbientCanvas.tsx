import {useEffect, useRef} from 'react';

interface FireAnchor {
  /** Normalized 0..1 coordinates matching the underlying 16:9 artwork */
  x: number;
  y: number;
  radius: number;
  intensity: number;
}

interface AmbientCanvasProps {
  fogCanvas?: HTMLCanvasElement | null;
  glowCanvas?: HTMLCanvasElement | null;
  fires?: readonly FireAnchor[];
  emberCount?: number;
  fogOpacity?: number;
  reducedMotion?: boolean;
  className?: string;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  life: number;
  maxLife: number;
}

function spawnEmber(width: number, height: number, scatterY = false): Ember {
  return {
    x: Math.random() * width,
    y: scatterY ? Math.random() * height : height + Math.random() * 40,
    vx: (Math.random() - 0.35) * 14,
    vy: -(10 + Math.random() * 24),
    size: 0.9 + Math.random() * 2.1,
    alpha: 0.25 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    life: scatterY ? Math.random() * 8 : 0,
    maxLife: 6 + Math.random() * 8,
  };
}

/**
 * Living 60fps atmospheric layer rendered behind the Myrenthia menu and loaders.
 * Uses pre-rendered offscreen fog and glow sprites so there is zero frame hitch.
 */
export function AmbientCanvas({
  fogCanvas,
  glowCanvas,
  fires = [],
  emberCount = 34,
  fogOpacity = 0.42,
  reducedMotion = false,
  className = 'absolute inset-0 h-full w-full pointer-events-none',
}: AmbientCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 1;
    let height = 1;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let embers: Ember[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      embers = Array.from({length: emberCount}, () => spawnEmber(width, height, true));
    };

    const drawFrame = (dt: number) => {
      elapsed += dt;
      ctx.clearRect(0, 0, width, height);

      // 1. Drifting atmospheric mist bands
      if (fogCanvas && fogCanvas.width > 0) {
        ctx.save();
        ctx.globalAlpha = fogOpacity;
        const speed1 = reducedMotion ? 0 : 12;
        const fogW = Math.max(width * 1.15, fogCanvas.width);
        const fogH = Math.max(height * 0.48, 220);
        const offset1 = -((elapsed * speed1) % fogW);
        ctx.drawImage(fogCanvas, offset1, height - fogH + 24, fogW, fogH);
        ctx.drawImage(fogCanvas, offset1 + fogW, height - fogH + 24, fogW, fogH);

        ctx.globalAlpha = fogOpacity * 0.55;
        const speed2 = reducedMotion ? 0 : 7;
        const offset2 = -((elapsed * speed2 + fogW * 0.42) % fogW);
        ctx.drawImage(fogCanvas, offset2, height * 0.36, fogW, fogH * 0.85);
        ctx.drawImage(fogCanvas, offset2 + fogW, height * 0.36, fogW, fogH * 0.85);
        ctx.restore();
      }

      // 2. Warm flickering watchfire / brazier halos anchored to artwork
      if (glowCanvas && glowCanvas.width > 0 && fires.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        fires.forEach((fire, idx) => {
          const pulse = reducedMotion
            ? 1
            : 0.88 +
              Math.sin(elapsed * (3.1 + idx * 0.7) + idx * 1.9) * 0.1 +
              Math.sin(elapsed * 7.4 + idx) * 0.04;
          const r = fire.radius * Math.max(width, height) * pulse;
          const fx = fire.x * width;
          const fy = fire.y * height;
          ctx.globalAlpha = fire.intensity * pulse;
          ctx.drawImage(glowCanvas, fx - r, fy - r, r * 2, r * 2);
        });
        ctx.restore();
      }

      // 3. Drifting golden embers & quiet dust motes
      ctx.save();
      for (let i = 0; i < embers.length; i += 1) {
        const e = embers[i];
        if (!reducedMotion) {
          e.life += dt;
          e.x += (e.vx + Math.sin(elapsed * 0.9 + e.phase) * 9) * dt;
          e.y += e.vy * dt;
          if (e.life > e.maxLife || e.y < -16 || e.x < -20 || e.x > width + 20) {
            embers[i] = spawnEmber(width, height, false);
          }
        }

        const lifeRatio = Math.max(0, Math.min(1, e.life / e.maxLife));
        const fade = Math.sin(lifeRatio * Math.PI);
        const a = e.alpha * (reducedMotion ? 0.65 : fade);
        if (a <= 0.01) continue;

        ctx.fillStyle = `rgba(245, 200, 120, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    resize();
    drawFrame(0);

    const observer = new ResizeObserver(() => {
      resize();
      if (reducedMotion) drawFrame(0);
    });
    observer.observe(canvas);

    if (!reducedMotion) {
      const tick = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        drawFrame(dt);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [emberCount, fires, fogCanvas, fogOpacity, glowCanvas, reducedMotion]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
