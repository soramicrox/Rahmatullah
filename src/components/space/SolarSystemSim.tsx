import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from 'react';
import {
  CircleDot,
  Compass,
  Eye,
  EyeOff,
  FastForward,
  Flame,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Rewind,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  AU_IN_WORLD_PX,
  createInitialSolarSystem,
  G_CONST,
  spawnExplosion,
  stepNBodyPhysics,
  type CelestialBody,
  type DebrisParticle,
  type Shockwave,
} from './solarPhysics';

interface SolarSystemSimProps {
  onBackToModes: () => void;
}

type SpawnTool = 'planet' | 'asteroid' | 'blackhole' | null;

interface SelectedTelemetry {
  id: string;
  name: string;
  kind: CelestialBody['kind'];
  massLabel: string;
  distanceLabel: string;
  speedLabel: string;
}

interface BackgroundStar {
  x: number;
  y: number;
  r: number;
  alpha: number;
  twinkleOffset: number;
}

const PLANET_PALETTE = [
  {color: '#a78bfa', glow: 'rgba(167, 139, 250, 0.45)'},
  {color: '#34d399', glow: 'rgba(52, 211, 153, 0.45)'},
  {color: '#f472b6', glow: 'rgba(244, 114, 182, 0.45)'},
  {color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.45)'},
  {color: '#fb923c', glow: 'rgba(251, 146, 60, 0.45)'},
] as const;

function createStarfield(count: number): BackgroundStar[] {
  return Array.from({length: count}, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.6 + Math.random() * 1.4,
    alpha: 0.25 + Math.random() * 0.7,
    twinkleOffset: Math.random() * Math.PI * 2,
  }));
}

function formatTelemetry(body: CelestialBody, sun: CelestialBody | undefined): SelectedTelemetry {
  const refX = sun ? sun.x : 0;
  const refY = sun ? sun.y : 0;
  const distPx = Math.hypot(body.x - refX, body.y - refY);
  const au = distPx / AU_IN_WORLD_PX;

  // Scale Earth orbital velocity (~9.2 sim units) to 29.78 km/s
  const simSpeed = Math.hypot(body.vx, body.vy);
  const earthRefSpeed = Math.sqrt((G_CONST * 10000) / AU_IN_WORLD_PX);
  const kmPerSec = (simSpeed / earthRefSpeed) * 29.78;

  const massLabel =
    body.mass >= 1000
      ? `${(body.mass / 10000).toFixed(2)} M☉`
      : `${body.mass.toFixed(body.mass < 1 ? 3 : 1)} M⊕`;

  return {
    id: body.id,
    name: body.name,
    kind: body.kind,
    massLabel,
    distanceLabel: body.kind === 'sun' ? '0.00 AU (Pusat)' : `${au.toFixed(2)} AU`,
    speedLabel: `${kmPerSec.toFixed(1)} km/s`,
  };
}

export function SolarSystemSim({onBackToModes}: SolarSystemSimProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bodiesRef = useRef<CelestialBody[]>(createInitialSolarSystem());
  const particlesRef = useRef<DebrisParticle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const starsRef = useRef<BackgroundStar[]>(createStarfield(220));
  const spawnCounterRef = useRef({planet: 1, asteroid: 1, blackhole: 1});

  const cameraRef = useRef({x: 0, y: 0, zoom: 0.85});
  const pointersRef = useRef<Map<number, {x: number; y: number}>>(new Map());
  const dragStartRef = useRef<{x: number; y: number; moved: boolean} | null>(null);
  const pinchDistRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [timeDirection, setTimeDirection] = useState<1 | -1>(1);
  const [timeScale, setTimeScale] = useState(1.0);
  const [collisionsEnabled, setCollisionsEnabled] = useState(true);
  const [spawnTool, setSpawnTool] = useState<SpawnTool>(null);
  const [selectedId, setSelectedId] = useState<string>('earth');
  const [telemetry, setTelemetry] = useState<SelectedTelemetry | null>(() => {
    const initial = bodiesRef.current;
    const earth = initial.find((b) => b.id === 'earth');
    const sun = initial.find((b) => b.id === 'sun');
    return earth ? formatTelemetry(earth, sun) : null;
  });
  const [controlsOpen, setControlsOpen] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const simStateRef = useRef({
    isPlaying,
    timeDirection,
    timeScale,
    collisionsEnabled,
    selectedId,
  });

  useEffect(() => {
    simStateRef.current = {
      isPlaying,
      timeDirection,
      timeScale,
      collisionsEnabled,
      selectedId,
    };
  }, [isPlaying, timeDirection, timeScale, collisionsEnabled, selectedId]);

  const showToast = useCallback((msg: string) => {
    setStatusMessage(msg);
  }, []);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(null), 2400);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const screenToWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return {wx: 0, wy: 0};
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left - rect.width / 2;
    const sy = clientY - rect.top - rect.height / 2;
    const cam = cameraRef.current;
    return {
      wx: sx / cam.zoom + cam.x,
      wy: sy / cam.zoom + cam.y,
    };
  }, []);

  const spawnBodyAt = useCallback(
    (wx: number, wy: number, tool: Exclude<SpawnTool, null>) => {
      const bodies = bodiesRef.current;
      // Find dominant mass (Sun or heaviest Black Hole) for natural initial orbit velocity
      const dominant =
        bodies.reduce<CelestialBody | null>((best, b) => {
          if (!best || b.mass > best.mass) return b;
          return best;
        }, null) ?? null;

      const dx = dominant ? wx - dominant.x : wx;
      const dy = dominant ? wy - dominant.y : wy;
      const dist = Math.max(24, Math.hypot(dx, dy));
      const orbitalSpeed = dominant
        ? Math.sqrt((G_CONST * dominant.mass) / dist)
        : 0;
      const tx = -dy / dist;
      const ty = dx / dist;

      let newBody: CelestialBody;

      if (tool === 'planet') {
        const count = spawnCounterRef.current.planet++;
        const palette = PLANET_PALETTE[count % PLANET_PALETTE.length];
        newBody = {
          id: `custom-planet-${Date.now()}-${count}`,
          name: `Planet #${count}`,
          kind: 'planet',
          x: wx,
          y: wy,
          vx: (dominant?.vx ?? 0) + tx * orbitalSpeed,
          vy: (dominant?.vy ?? 0) + ty * orbitalSpeed,
          mass: 2.5 + (count % 4) * 2.2,
          radius: 7.5 + (count % 3) * 1.5,
          color: palette.color,
          glowColor: palette.glow,
          trail: [],
        };
        showToast(`${newBody.name} ditambahkan ke orbit`);
      } else if (tool === 'asteroid') {
        const count = spawnCounterRef.current.asteroid++;
        newBody = {
          id: `asteroid-${Date.now()}-${count}`,
          name: `Asteroid #${count}`,
          kind: 'asteroid',
          x: wx,
          y: wy,
          vx: (dominant?.vx ?? 0) + tx * orbitalSpeed * 0.82,
          vy: (dominant?.vy ?? 0) + ty * orbitalSpeed * 0.82,
          mass: 0.04,
          radius: 3.4,
          color: '#cbd5e1',
          glowColor: 'rgba(203, 213, 225, 0.3)',
          trail: [],
        };
        showToast(`${newBody.name} diluncurkan`);
      } else {
        const count = spawnCounterRef.current.blackhole++;
        newBody = {
          id: `blackhole-${Date.now()}-${count}`,
          name: `Black Hole #${count}`,
          kind: 'blackhole',
          x: wx,
          y: wy,
          vx: tx * orbitalSpeed * 0.15,
          vy: ty * orbitalSpeed * 0.15,
          mass: 7500,
          radius: 17,
          color: '#09090b',
          glowColor: 'rgba(168, 85, 247, 0.85)',
          trail: [],
        };
        showToast(`${newBody.name} aktif — gravitasi ekstrem!`);
      }

      bodies.push(newBody);
      setSelectedId(newBody.id);
      const sun = bodies.find((b) => b.kind === 'sun');
      setTelemetry(formatTelemetry(newBody, sun));
    },
    [showToast],
  );

  const handleExplodeSelected = useCallback(() => {
    const bodies = bodiesRef.current;
    const targetIdx = bodies.findIndex((b) => b.id === selectedId);
    if (targetIdx === -1) {
      showToast('Klik planet dulu sebelum meledakkan');
      return;
    }
    const target = bodies[targetIdx];
    if (target.kind === 'blackhole') {
      showToast('Black hole tidak dapat diledakkan');
      return;
    }

    spawnExplosion(
      particlesRef.current,
      shockwavesRef.current,
      target.x,
      target.y,
      target.vx,
      target.vy,
      target.color,
      target.radius,
      target.kind === 'sun' ? 75 : 48,
    );
    bodies.splice(targetIdx, 1);
    showToast(`${target.name} meledak menjadi partikel!`);

    const fallback = bodies.find((b) => b.kind !== 'sun') ?? bodies[0] ?? null;
    setSelectedId(fallback ? fallback.id : '');
    const sun = bodies.find((b) => b.kind === 'sun');
    setTelemetry(fallback ? formatTelemetry(fallback, sun) : null);
  }, [selectedId, showToast]);

  const handleTriggerCollision = useCallback(() => {
    setCollisionsEnabled(true);
    const bodies = bodiesRef.current;
    const target =
      bodies.find((b) => b.id === selectedId && b.kind !== 'sun') ??
      bodies.find((b) => b.kind === 'planet') ??
      bodies[0];

    if (!target) {
      showToast('Tidak ada objek untuk ditabrak');
      return;
    }

    // Spawn a high-mass rogue asteroid aimed directly at the target's lead trajectory
    const approachAngle = Math.atan2(target.y, target.x) + 0.45;
    const spawnDist = 75;
    const sx = target.x + Math.cos(approachAngle) * spawnDist;
    const sy = target.y + Math.sin(approachAngle) * spawnDist;
    const speed = 13.5;
    const vx = target.vx - Math.cos(approachAngle) * speed;
    const vy = target.vy - Math.sin(approachAngle) * speed;

    const count = spawnCounterRef.current.asteroid++;
    const impactor: CelestialBody = {
      id: `impactor-${Date.now()}-${count}`,
      name: `Meteor Penabrak #${count}`,
      kind: 'asteroid',
      x: sx,
      y: sy,
      vx,
      vy,
      mass: Math.max(0.4, target.mass * 0.38),
      radius: 5.5,
      color: '#fb7185',
      glowColor: 'rgba(251, 113, 133, 0.65)',
      trail: [],
    };
    bodies.push(impactor);
    setIsPlaying(true);
    showToast(`Meteor mengarah ke ${target.name}!`);
  }, [selectedId, showToast]);

  const handleReset = useCallback(() => {
    bodiesRef.current = createInitialSolarSystem();
    particlesRef.current = [];
    shockwavesRef.current = [];
    cameraRef.current = {x: 0, y: 0, zoom: 0.85};
    setSpawnTool(null);
    setIsPlaying(true);
    setTimeDirection(1);
    setTimeScale(1.0);
    setSelectedId('earth');
    const earth = bodiesRef.current.find((b) => b.id === 'earth');
    const sun = bodiesRef.current.find((b) => b.kind === 'sun');
    setTelemetry(earth ? formatTelemetry(earth, sun) : null);
    showToast('Tata Surya dikembalikan ke kondisi awal');
  }, [showToast]);

  // Main physics + render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let frameCount = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const render = (now: number) => {
      const state = simStateRef.current;
      const bodies = bodiesRef.current;
      const particles = particlesRef.current;
      const shockwaves = shockwavesRef.current;

      // Physics step with sub-stepping for stability up to 100x
      if (state.isPlaying && bodies.length > 0) {
        const baseStep = 0.045;
        const totalDt = baseStep * state.timeScale * state.timeDirection;
        const substeps = Math.min(90, Math.max(1, Math.ceil(state.timeScale * 1.4)));
        const subDt = totalDt / substeps;

        for (let s = 0; s < substeps; s++) {
          const {removedIds} = stepNBodyPhysics(
            bodies,
            particles,
            shockwaves,
            subDt,
            state.collisionsEnabled,
          );
          if (removedIds.size > 0) {
            for (let i = bodies.length - 1; i >= 0; i--) {
              if (removedIds.has(bodies[i].id)) {
                bodies.splice(i, 1);
              }
            }
          }
        }

        // Record orbital trails every 2 frames
        if (frameCount % 2 === 0) {
          for (let i = 0; i < bodies.length; i++) {
            const b = bodies[i];
            if (b.kind === 'sun') continue;
            b.trail.push({x: b.x, y: b.y});
            if (b.trail.length > 95) {
              b.trail.shift();
            }
          }
        }
      }

      // Periodic telemetry refresh (every 8 frames)
      if (frameCount % 8 === 0) {
        const sun = bodies.find((b) => b.kind === 'sun');
        const active = bodies.find((b) => b.id === state.selectedId) ?? null;
        setTelemetry(active ? formatTelemetry(active, sun) : null);
      }

      // Draw frame
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const cam = cameraRef.current;

      ctx.fillStyle = '#04060e';
      ctx.fillRect(0, 0, width, height);

      // Background stars
      const stars = starsRef.current;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const twinkle = 0.72 + 0.28 * Math.sin(now * 0.0015 + st.twinkleOffset);
        ctx.fillStyle = `rgba(226, 232, 240, ${st.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      // Subtle reference orbit rings around origin for visual depth
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.lineWidth = 1 / cam.zoom;
      [54, 118, 228, 304, 440].forEach((ringR) => {
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Orbital trails
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (b.trail.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(b.trail[0].x, b.trail[0].y);
        for (let k = 1; k < b.trail.length; k++) {
          ctx.lineTo(b.trail[k].x, b.trail[k].y);
        }
        ctx.strokeStyle = b.glowColor;
        ctx.lineWidth = Math.max(1.1 / cam.zoom, 1.2);
        ctx.stroke();
      }

      // Shockwaves
      for (let i = 0; i < shockwaves.length; i++) {
        const sw = shockwaves[i];
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = 2.5 / cam.zoom;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Debris particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Bodies
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];

        if (b.kind === 'sun') {
          const grad = ctx.createRadialGradient(b.x, b.y, b.radius * 0.2, b.x, b.y, b.radius * 3.2);
          grad.addColorStop(0, 'rgba(254, 240, 138, 1)');
          grad.addColorStop(0.32, 'rgba(251, 191, 36, 0.75)');
          grad.addColorStop(0.65, 'rgba(245, 158, 11, 0.18)');
          grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius * 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.kind === 'blackhole') {
          // Accretion disk & gravitational halo
          const halo = ctx.createRadialGradient(b.x, b.y, b.radius * 0.8, b.x, b.y, b.radius * 3.6);
          halo.addColorStop(0, 'rgba(168, 85, 247, 0.9)');
          halo.addColorStop(0.35, 'rgba(234, 88, 12, 0.5)');
          halo.addColorStop(0.7, 'rgba(139, 92, 246, 0.14)');
          halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius * 3.6, 0, Math.PI * 2);
          ctx.fill();

          // Tilted accretion ring
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(-0.35);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, b.radius * 2.15, b.radius * 0.65, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Event horizon core
          ctx.fillStyle = '#000000';
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 1.6 / cam.zoom;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          // Planet or Asteroid glow
          ctx.fillStyle = b.glowColor;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius * 1.65, 0, Math.PI * 2);
          ctx.fill();

          if (b.hasRings) {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(-0.32);
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.6)';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.ellipse(0, 0, b.radius * 1.95, b.radius * 0.55, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Selection reticle
        if (b.id === state.selectedId) {
          const reticleR = b.radius + 7 / cam.zoom;
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 1.8 / cam.zoom;
          ctx.beginPath();
          ctx.arc(b.x, b.y, reticleR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Crisp body label when zoomed enough or selected
        if (cam.zoom > 0.45 || b.id === state.selectedId || b.kind === 'sun' || b.kind === 'blackhole') {
          ctx.font = `${Math.max(10, 11 / cam.zoom)}px "DM Sans", sans-serif`;
          ctx.fillStyle = b.id === state.selectedId ? '#e9d5ff' : 'rgba(226, 232, 240, 0.78)';
          ctx.textAlign = 'center';
          ctx.fillText(b.name, b.x, b.y - b.radius - 8 / cam.zoom);
        }
      }

      ctx.restore();

      frameCount++;
      animationId = window.requestAnimationFrame(render);
    };

    animationId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animationId);
    };
  }, []);

  // Pointer & touch gestures (tap/click select or spawn, drag pan, pinch zoom)
  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});

    if (pointersRef.current.size === 1) {
      dragStartRef.current = {x: e.clientX, y: e.clientY, moved: false};
      pinchDistRef.current = null;
    } else if (pointersRef.current.size === 2) {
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

    if (pointersRef.current.size === 1 && dragStartRef.current) {
      const totalMove = Math.hypot(
        e.clientX - dragStartRef.current.x,
        e.clientY - dragStartRef.current.y,
      );
      if (totalMove > 6) {
        dragStartRef.current.moved = true;
        cameraRef.current.x -= dx / cameraRef.current.zoom;
        cameraRef.current.y -= dy / cameraRef.current.zoom;
      }
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchDistRef.current) {
        const ratio = dist / pinchDistRef.current;
        cameraRef.current.zoom = Math.max(0.22, Math.min(4.0, cameraRef.current.zoom * ratio));
      }
      pinchDistRef.current = dist;
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const wasTap =
      pointersRef.current.size === 1 &&
      dragStartRef.current &&
      !dragStartRef.current.moved;

    pointersRef.current.delete(e.pointerId);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (pointersRef.current.size < 2) {
      pinchDistRef.current = null;
    }

    if (wasTap) {
      const {wx, wy} = screenToWorld(e.clientX, e.clientY);

      if (spawnTool) {
        spawnBodyAt(wx, wy, spawnTool);
        return;
      }

      // Pick nearest body within generous screen hit threshold
      const hitThresholdWorld = Math.max(24 / cameraRef.current.zoom, 18);
      let closest: CelestialBody | null = null;
      let bestDist = Infinity;

      for (const b of bodiesRef.current) {
        const d = Math.hypot(b.x - wx, b.y - wy);
        if (d <= b.radius + hitThresholdWorld && d < bestDist) {
          bestDist = d;
          closest = b;
        }
      }

      if (closest) {
        setSelectedId(closest.id);
        const sun = bodiesRef.current.find((b) => b.kind === 'sun');
        setTelemetry(formatTelemetry(closest, sun));
      }
    }
  };

  const handleWheel = (e: WheelEvent<HTMLCanvasElement>) => {
    const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
    cameraRef.current.zoom = Math.max(
      0.22,
      Math.min(4.0, cameraRef.current.zoom * zoomFactor),
    );
  };

  // Logarithmic slider mapping for smooth 0.1x .. 100x control
  const sliderToSpeed = (val: number): number => {
    const raw = Math.pow(10, val);
    return Number(raw.toFixed(raw < 1 ? 1 : raw < 10 ? 1 : 0));
  };
  const speedToSlider = (spd: number): number => Math.log10(Math.max(0.1, spd));

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#04060e] text-white select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={`h-full w-full touch-none ${
          spawnTool ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Top-Left Navigation & Zoom Controls */}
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
          onClick={() => setControlsOpen((prev) => !prev)}
          className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#0b1022]/85 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:border-[#7c3aed] hover:bg-[#28018a] sm:text-sm"
        >
          {controlsOpen ? (
            <>
              <EyeOff className="h-4 w-4 text-violet-300" />
              <span>Sembunyikan Kontrol</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 text-violet-300" />
              <span>Tampilkan Kontrol</span>
            </>
          )}
        </button>

        <div className="pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#0b1022]/85 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => {
              cameraRef.current.zoom = Math.min(4, cameraRef.current.zoom * 1.25);
            }}
            aria-label="Zoom in"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-white/90 transition-colors hover:bg-[#28018a]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              cameraRef.current.zoom = Math.max(0.22, cameraRef.current.zoom * 0.8);
            }}
            aria-label="Zoom out"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-white/90 transition-colors hover:bg-[#28018a]"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              cameraRef.current = {x: 0, y: 0, zoom: 0.85};
            }}
            className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-white/85 transition-colors hover:bg-[#28018a] hover:text-white"
          >
            Pusat
          </button>
        </div>
      </div>

      {/* Selected Object Telemetry Card (Right side below Exit button) */}
      {telemetry && (
        <aside
          aria-label="Informasi Objek"
          className="pointer-events-auto absolute top-16 right-3 z-20 w-56 rounded-2xl border border-white/15 bg-[#0b1022]/85 p-3.5 backdrop-blur-md sm:top-18 sm:right-4 sm:w-64 sm:p-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
            <span className="truncate font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
              {telemetry.name}
            </span>
            <span className="text-[11px] font-semibold tracking-wider text-violet-300 uppercase">
              {telemetry.kind === 'blackhole'
                ? 'Black Hole'
                : telemetry.kind === 'sun'
                  ? 'Bintang'
                  : telemetry.kind === 'asteroid'
                    ? 'Asteroid'
                    : 'Planet'}
            </span>
          </div>
          <dl className="mt-2.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Massa</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {telemetry.massLabel}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Jarak Matahari</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {telemetry.distanceLabel}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Kecepatan</dt>
              <dd className="font-mono font-semibold text-violet-200 tabular-nums">
                {telemetry.speedLabel}
              </dd>
            </div>
          </dl>
        </aside>
      )}

      {/* Spawn Instruction / Toast Banner */}
      {(spawnTool || statusMessage) && (
        <div className="pointer-events-none absolute top-16 left-1/2 z-20 -translate-x-1/2 sm:top-4">
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-violet-400/40 bg-[#1a0b3b]/90 px-4 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md sm:text-sm">
            <Sparkles className="h-4 w-4 shrink-0 text-violet-300" />
            <span>
              {spawnTool
                ? `Tap / klik layar untuk menaruh ${
                    spawnTool === 'planet'
                      ? 'Planet Baru'
                      : spawnTool === 'asteroid'
                        ? 'Asteroid'
                        : 'Black Hole'
                  }`
                : statusMessage}
            </span>
            {spawnTool && (
              <button
                type="button"
                onClick={() => setSpawnTool(null)}
                className="ml-1 cursor-pointer rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold hover:bg-white/25"
              >
                Batal
              </button>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Left / Bottom Control Dock */}
      {controlsOpen && (
        <section
          aria-label="Panel Kontrol Simulasi"
          className="pointer-events-auto absolute bottom-3 left-3 z-20 max-h-[calc(100vh-76px)] w-[300px] overflow-y-auto rounded-2xl border border-white/15 bg-[#0b1022]/90 p-3.5 shadow-2xl backdrop-blur-md sm:bottom-4 sm:left-4 sm:w-[340px] sm:p-4"
        >
          {/* Time Control */}
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Time Control
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  isPlaying
                    ? 'bg-[#28018a] text-white hover:bg-[#3b07bd]'
                    : 'bg-emerald-600 text-white hover:bg-emerald-500'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setTimeDirection(-1)}
                className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                  timeDirection === -1
                    ? 'bg-[#28018a] text-white ring-1 ring-violet-400'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                <Rewind className="h-3.5 w-3.5" />
                <span>Mundur</span>
              </button>

              <button
                type="button"
                onClick={() => setTimeDirection(1)}
                className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                  timeDirection === 1
                    ? 'bg-[#28018a] text-white ring-1 ring-violet-400'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                <span>Maju</span>
                <FastForward className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Kecepatan Waktu</span>
                <span className="font-mono font-bold text-violet-300 tabular-nums">
                  {timeScale}x {timeDirection === -1 ? '(Mundur)' : ''}
                </span>
              </div>
              <input
                type="range"
                min={-1}
                max={2}
                step={0.05}
                value={speedToSlider(timeScale)}
                onChange={(e) => setTimeScale(sliderToSpeed(Number(e.target.value)))}
                aria-label="Kecepatan Waktu"
                className="mt-1.5 h-2 w-full cursor-pointer accent-violet-500"
              />
              <div className="mt-0.5 flex justify-between font-mono text-[10px] text-slate-400">
                <span>0.1x</span>
                <span>1x</span>
                <span>10x</span>
                <span>100x</span>
              </div>
            </div>
          </div>

          {/* Tambah Objek */}
          <div className="mt-3.5 border-t border-white/10 pt-3">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Tambah Objek (Klik Layar)
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  setSpawnTool((prev) => (prev === 'planet' ? null : 'planet'))
                }
                className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition-colors ${
                  spawnTool === 'planet'
                    ? 'bg-[#28018a] text-white ring-2 ring-violet-400'
                    : 'bg-white/10 text-slate-100 hover:bg-[#28018a]'
                }`}
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>Planet</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setSpawnTool((prev) => (prev === 'asteroid' ? null : 'asteroid'))
                }
                className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition-colors ${
                  spawnTool === 'asteroid'
                    ? 'bg-[#28018a] text-white ring-2 ring-violet-400'
                    : 'bg-white/10 text-slate-100 hover:bg-[#28018a]'
                }`}
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>Asteroid</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setSpawnTool((prev) => (prev === 'blackhole' ? null : 'blackhole'))
                }
                className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition-colors ${
                  spawnTool === 'blackhole'
                    ? 'bg-purple-700 text-white ring-2 ring-purple-300'
                    : 'bg-white/10 text-slate-100 hover:bg-purple-700'
                }`}
              >
                <CircleDot className="h-3.5 w-3.5 shrink-0" />
                <span>Black Hole</span>
              </button>
            </div>
          </div>

          {/* Ledakkan, Tabrakan, Reset */}
          <div className="mt-3.5 border-t border-white/10 pt-3">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Aksi &amp; Fisika
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleExplodeSelected}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-600/90 px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-500"
              >
                <Flame className="h-4 w-4 shrink-0" />
                <span>Ledakkan</span>
              </button>

              <button
                type="button"
                onClick={handleTriggerCollision}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-600/90 px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-500"
              >
                <Zap className="h-4 w-4 shrink-0" />
                <span>Tabrakan</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/12 px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#28018a]"
              >
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>Reset</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setCollisionsEnabled((prev) => !prev)}
              className="mt-2 flex min-h-[38px] w-full cursor-pointer items-center justify-between rounded-xl bg-white/6 px-3 py-1.5 text-xs text-slate-200 transition-colors hover:bg-white/12"
            >
              <span>Fisika Tabrakan Antar Objek</span>
              <span
                className={`font-semibold ${
                  collisionsEnabled ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {collisionsEnabled ? 'AKTIF' : 'MATI'}
              </span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
