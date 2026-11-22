import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from 'react';
import {Compass, Minus, Pause, Play, Plus, RotateCcw, Sun} from 'lucide-react';

interface MilkyWaySimProps {
  onBackToModes: () => void;
  onEnterSolarSystem: () => void;
}

interface GalaxyStar {
  x: number;
  y: number;
  z: number;
  size: number;
  color: string;
  alpha: number;
}

function generateMilkyWayStars(count: number): GalaxyStar[] {
  const stars: GalaxyStar[] = [];
  const arms = 4;
  const armColors = [
    '#e0e7ff',
    '#c4b5fd',
    '#93c5fd',
    '#fde68a',
    '#f8fafc',
  ];

  for (let i = 0; i < count; i++) {
    const isCore = i < count * 0.22;
    if (isCore) {
      // Galactic central bar / bulge
      const r = Math.pow(Math.random(), 1.8) * 95;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      stars.push({
        x: Math.cos(theta) * Math.cos(phi) * r * 1.25,
        y: Math.sin(phi) * r * 0.42,
        z: Math.sin(theta) * Math.cos(phi) * r,
        size: 0.9 + Math.random() * 1.8,
        color: i % 3 === 0 ? '#fde68a' : '#fef3c7',
        alpha: 0.45 + Math.random() * 0.55,
      });
    } else {
      // 4 logarithmic spiral arms + scattered disk
      const armIdx = i % arms;
      const radius = 35 + Math.pow(Math.random(), 0.78) * 320;
      const spinAngle = radius * 0.0175;
      const baseAngle = (armIdx / arms) * Math.PI * 2;
      const spread = (Math.random() - 0.5) * (0.42 + radius * 0.0014);
      const angle = baseAngle + spinAngle + spread;

      const diskThickness = 18 * Math.exp(-radius / 210) + 4;
      const y = (Math.random() - 0.5) * 2 * diskThickness;

      stars.push({
        x: Math.cos(angle) * radius,
        y,
        z: Math.sin(angle) * radius,
        size: 0.65 + Math.random() * 1.6,
        color: armColors[i % armColors.length],
        alpha: 0.35 + Math.random() * 0.65,
      });
    }
  }

  return stars;
}

// Sun location in the Orion Spur (~54% radial distance from galactic core)
const SUN_POS = {x: 148, y: 3, z: -112};

export function MilkyWaySim({
  onBackToModes,
  onEnterSolarSystem,
}: MilkyWaySimProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const starsRef = useRef<GalaxyStar[]>(generateMilkyWayStars(3600));

  const viewRef = useRef({
    yaw: 0.55,
    pitch: 0.62,
    zoom: 1.05,
    spinOffset: 0,
  });

  const pointersRef = useRef<Map<number, {x: number; y: number}>>(new Map());
  const pinchDistRef = useRef<number | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(autoRotate);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const project = (
      px: number,
      py: number,
      pz: number,
      cx: number,
      cy: number,
      cosY: number,
      sinY: number,
      cosP: number,
      sinP: number,
      zoom: number,
    ) => {
      // Rotate around Y (yaw)
      const x1 = px * cosY - pz * sinY;
      const z1 = px * sinY + pz * cosY;
      // Rotate around X (pitch)
      const y2 = py * cosP - z1 * sinP;
      const z2 = py * sinP + z1 * cosP;

      const fov = 760;
      const depth = fov + z2;
      if (depth <= 40) return null;
      const scale = (fov / depth) * zoom;
      return {
        sx: cx + x1 * scale,
        sy: cy + y2 * scale,
        scale,
        z: z2,
      };
    };

    const render = (now: number) => {
      const delta = (now - lastTime) * 0.001;
      lastTime = now;

      if (autoRotateRef.current) {
        viewRef.current.spinOffset += delta * 0.08;
      }

      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const cx = width / 2;
      const cy = height / 2;
      const {yaw, pitch, zoom, spinOffset} = viewRef.current;

      const totalYaw = yaw + spinOffset;
      const cosY = Math.cos(totalYaw);
      const sinY = Math.sin(totalYaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      // Deep cosmos backdrop
      ctx.fillStyle = '#03050c';
      ctx.fillRect(0, 0, width, height);

      // Soft galactic core glow projected at origin
      const coreProj = project(0, 0, 0, cx, cy, cosY, sinY, cosP, sinP, zoom);
      if (coreProj) {
        const coreR = Math.max(40, 145 * coreProj.scale);
        const coreGrad = ctx.createRadialGradient(
          coreProj.sx,
          coreProj.sy,
          2,
          coreProj.sx,
          coreProj.sy,
          coreR,
        );
        coreGrad.addColorStop(0, 'rgba(254, 243, 199, 0.72)');
        coreGrad.addColorStop(0.25, 'rgba(196, 181, 253, 0.34)');
        coreGrad.addColorStop(0.6, 'rgba(99, 102, 241, 0.10)');
        coreGrad.addColorStop(1, 'rgba(3, 5, 12, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(coreProj.sx, coreProj.sy, coreR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw 3,600 spiral stars
      const stars = starsRef.current;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const p = project(
          st.x,
          st.y,
          st.z,
          cx,
          cy,
          cosY,
          sinY,
          cosP,
          sinP,
          zoom,
        );
        if (!p) continue;
        if (p.sx < -10 || p.sx > width + 10 || p.sy < -10 || p.sy > height + 10) {
          continue;
        }
        const radius = Math.max(0.55, st.size * p.scale * 0.85);
        ctx.globalAlpha = Math.min(1, st.alpha * (0.65 + 0.35 * p.scale));
        ctx.fillStyle = st.color;
        ctx.fillRect(p.sx - radius * 0.5, p.sy - radius * 0.5, radius, radius);
      }
      ctx.globalAlpha = 1;

      // Project & highlight our Sun (Matahari)
      const sunProj = project(
        SUN_POS.x,
        SUN_POS.y,
        SUN_POS.z,
        cx,
        cy,
        cosY,
        sinY,
        cosP,
        sinP,
        zoom,
      );
      if (sunProj) {
        const pulse = 1 + 0.18 * Math.sin(now * 0.004);

        const sunGlow = ctx.createRadialGradient(
          sunProj.sx,
          sunProj.sy,
          1,
          sunProj.sx,
          sunProj.sy,
          22 * pulse,
        );
        sunGlow.addColorStop(0, 'rgba(254, 240, 138, 1)');
        sunGlow.addColorStop(0.45, 'rgba(251, 191, 36, 0.45)');
        sunGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(sunProj.sx, sunProj.sy, 22 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Target reticle
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sunProj.sx, sunProj.sy, 11 * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(sunProj.sx, sunProj.sy, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Callout line + Matahari label
        const labelX = sunProj.sx + 18;
        const labelY = sunProj.sy - 18;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sunProj.sx + 7, sunProj.sy - 7);
        ctx.lineTo(labelX, labelY);
        ctx.lineTo(labelX + 8, labelY);
        ctx.stroke();

        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        const text = 'Matahari (Tata Surya)';
        const textW = ctx.measureText(text).width;
        ctx.fillStyle = 'rgba(11, 16, 34, 0.88)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(labelX + 8, labelY - 13, textW + 16, 24, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(text, labelX + 16, labelY - 1);
      }

      animationId = window.requestAnimationFrame(render);
    };

    animationId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animationId);
    };
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const prev = pointersRef.current.get(e.pointerId);
    if (!prev) return;

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});

    if (pointersRef.current.size === 1) {
      viewRef.current.yaw += dx * 0.0065;
      viewRef.current.pitch = Math.max(
        -1.35,
        Math.min(1.45, viewRef.current.pitch + dy * 0.0065),
      );
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchDistRef.current) {
        const ratio = dist / pinchDistRef.current;
        viewRef.current.zoom = Math.max(
          0.42,
          Math.min(4.8, viewRef.current.zoom * ratio),
        );
      }
      pinchDistRef.current = dist;
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (pointersRef.current.size < 2) {
      pinchDistRef.current = null;
    }
  };

  const handleWheel = (e: WheelEvent<HTMLCanvasElement>) => {
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    viewRef.current.zoom = Math.max(
      0.42,
      Math.min(4.8, viewRef.current.zoom * factor),
    );
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#03050c] text-white select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
      />

      {/* Top-Left Mode & Info */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 sm:top-4 sm:left-4">
        <button
          type="button"
          onClick={onBackToModes}
          className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#0b1022]/85 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:border-[#7c3aed] hover:bg-[#28018a] sm:text-sm"
        >
          <Compass className="h-4 w-4 text-violet-300" />
          <span>Pilih Mode</span>
        </button>

        <button
          type="button"
          onClick={onEnterSolarSystem}
          className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 backdrop-blur-md transition-colors hover:bg-amber-500 hover:text-slate-950 sm:text-sm"
        >
          <Sun className="h-4 w-4" />
          <span>Masuk ke Tata Surya</span>
        </button>
      </div>

      {/* Bottom Controls HUD */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-end justify-between gap-3 sm:inset-x-4 sm:bottom-4">
        <div className="pointer-events-auto max-w-sm rounded-2xl border border-white/15 bg-[#0b1022]/85 px-4 py-3 backdrop-blur-md">
          <h2 className="font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
            Galaksi Bima Sakti
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Drag layar untuk memutar 3D · Scroll / pinch untuk zoom · Matahari berada di
            lengan Orion (~26.000 tahun cahaya dari pusat).
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-[#0b1022]/85 p-2 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              autoRotate
                ? 'bg-[#28018a] text-white'
                : 'bg-white/10 text-slate-200 hover:bg-[#28018a]'
            }`}
          >
            {autoRotate ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{autoRotate ? 'Jeda Rotasi' : 'Putar'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              viewRef.current.zoom = Math.min(4.8, viewRef.current.zoom * 1.25);
            }}
            aria-label="Zoom in"
            className="inline-flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-[#28018a]"
          >
            <Plus className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              viewRef.current.zoom = Math.max(0.42, viewRef.current.zoom * 0.8);
            }}
            aria-label="Zoom out"
            className="inline-flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-[#28018a]"
          >
            <Minus className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              viewRef.current = {yaw: 0.55, pitch: 0.62, zoom: 1.05, spinOffset: 0};
            }}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#28018a]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
