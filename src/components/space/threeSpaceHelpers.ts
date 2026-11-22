import * as THREE from 'three';
import type {PlanetTextureKind} from './solarPhysics';

export function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

export function createGlowTexture(
  innerColor = 'rgba(255,255,255,1)',
  midColor = 'rgba(196,181,253,0.45)',
  outerColor = 'rgba(0,0,0,0)',
  size = 128,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.28, midColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSharpStarTexture(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.16, 'rgba(255,255,255,0.94)');
    grad.addColorStop(0.36, 'rgba(226,232,240,0.28)');
    grad.addColorStop(0.7, 'rgba(196,181,253,0.05)');
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createZodiacalGlowTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(254, 249, 195, 0.34)');
    grad.addColorStop(0.22, 'rgba(253, 224, 71, 0.16)');
    grad.addColorStop(0.55, 'rgba(251, 191, 36, 0.05)');
    grad.addColorStop(0.85, 'rgba(245, 158, 11, 0.015)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSpiralGalaxyNebulaTexture(size = 1024): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const maxR = size * 0.49;

    ctx.clearRect(0, 0, size, size);

    // 1. Broad continuous inter-arm stellar mist & outer violet-amber disk so there are ZERO black gaps
    const diskGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
    diskGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.98)');
    diskGrad.addColorStop(0.11, 'rgba(254, 249, 195, 0.88)');
    diskGrad.addColorStop(0.24, 'rgba(217, 159, 92, 0.52)');
    diskGrad.addColorStop(0.45, 'rgba(139, 92, 246, 0.34)');
    diskGrad.addColorStop(0.72, 'rgba(79, 70, 229, 0.18)');
    diskGrad.addColorStop(0.92, 'rgba(59, 130, 246, 0.06)');
    diskGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = diskGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Elliptical golden-white barred core aligned with galaxy bar tilt (0.55 rad)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.55);
    ctx.scale(1.48, 0.76);
    const barGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.16);
    barGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    barGrad.addColorStop(0.35, 'rgba(254, 243, 199, 0.72)');
    barGrad.addColorStop(0.75, 'rgba(217, 119, 6, 0.25)');
    barGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. 4 continuous overlapping luminous spiral arm ribbons (matching r*0.021 twist across r=0..330)
    const rand = mulberry32(42071);
    const worldToPx = (maxR / 330);
    ctx.globalCompositeOperation = 'lighter';
    for (let arm = 0; arm < 4; arm++) {
      const baseBranch = (arm / 4) * Math.PI * 2;
      const steps = 110;
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1);
        const rWorld = 24 + t * 288;
        const angle = baseBranch + rWorld * 0.021;
        const px = cx + Math.cos(angle) * rWorld * worldToPx;
        const py = cy + Math.sin(angle) * rWorld * worldToPx;
        const puffR = (38 + t * 26) * (0.85 + rand() * 0.35);

        const g = ctx.createRadialGradient(px, py, 0, px, py, puffR);
        if (t < 0.3) {
          g.addColorStop(0, 'rgba(254, 243, 199, 0.16)');
          g.addColorStop(0.5, 'rgba(217, 119, 6, 0.08)');
        } else if (t < 0.65) {
          g.addColorStop(0, arm % 2 === 0 ? 'rgba(196, 181, 253, 0.14)' : 'rgba(253, 230, 138, 0.12)');
          g.addColorStop(0.5, 'rgba(139, 92, 246, 0.06)');
        } else {
          g.addColorStop(0, 'rgba(147, 197, 253, 0.11)');
          g.addColorStop(0.55, 'rgba(124, 58, 237, 0.05)');
        }
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, puffR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Orion Spur ribbon glow around Matahari region
    for (let s = 0; s < 36; s++) {
      const t = s / 35;
      const rWorld = 104 + t * 134;
      const angle = -0.65 + (t - 0.49) * 0.52;
      const px = cx + Math.cos(angle) * rWorld * worldToPx;
      const py = cy + Math.sin(angle) * rWorld * worldToPx;
      const puffR = 34;
      const g = ctx.createRadialGradient(px, py, 0, px, py, puffR);
      g.addColorStop(0, 'rgba(191, 219, 254, 0.14)');
      g.addColorStop(0.55, 'rgba(167, 139, 250, 0.06)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, puffR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSpiralDustLaneTexture(size = 1024): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const maxR = size * 0.48;
    const worldToPx = maxR / 320;
    const rand = mulberry32(88317);

    ctx.clearRect(0, 0, size, size);

    // Rich dark brown filamentary dust lanes winding along the inner edge of all 4 spiral arms
    for (let arm = 0; arm < 4; arm++) {
      const baseBranch = (arm / 4) * Math.PI * 2;
      const steps = 135;
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1);
        const rWorld = 28 + t * 265;
        const angle = baseBranch + rWorld * 0.021 - 0.22 + (rand() - 0.5) * 0.12;
        const px = cx + Math.cos(angle) * rWorld * worldToPx;
        const py = cy + Math.sin(angle) * rWorld * worldToPx;
        const puffR = (16 + t * 22) * (0.75 + rand() * 0.5);
        const alpha = (1 - t * 0.55) * 0.22;

        const g = ctx.createRadialGradient(px, py, 0, px, py, puffR);
        g.addColorStop(0, `rgba(42, 22, 10, ${alpha.toFixed(3)})`);
        g.addColorStop(0.55, `rgba(68, 36, 17, ${(alpha * 0.55).toFixed(3)})`);
        g.addColorStop(1, 'rgba(28, 14, 6, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, puffR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random generator for consistent procedural planet maps
function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function createPlanetTexture(
  kind: PlanetTextureKind,
  baseColorHex: string,
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const rand = mulberry32(
    kind.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17),
  );

  if (kind === 'sun') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(0.5, '#fde047');
    grad.addColorStop(1, '#ea580c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 240; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 3 + rand() * 14;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(255, 251, 235, 0.36)'
          : i % 2 === 0
            ? 'rgba(234, 88, 12, 0.34)'
            : 'rgba(251, 191, 36, 0.35)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'earth') {
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, w, h);

    // Subtle ocean variation
    for (let i = 0; i < 50; i++) {
      ctx.fillStyle = 'rgba(2, 132, 199, 0.25)';
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 18 + rand() * 28, 8 + rand() * 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Continents
    for (let i = 0; i < 22; i++) {
      const cx = rand() * w;
      const cy = 18 + rand() * (h - 36);
      const rx = 10 + rand() * 24;
      const ry = 7 + rand() * 15;
      ctx.fillStyle = i % 4 === 0 ? '#a16207' : '#15803d';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Polar ice caps
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, w, 9);
    ctx.fillRect(0, h - 9, w, 9);

    // Wispy cloud bands
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 14 + rand() * 28, 2 + rand() * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'jupiter' || kind === 'saturn' || kind === 'venus' || kind === 'uranus' || kind === 'neptune') {
    const palettes: Record<string, string[]> = {
      jupiter: ['#d97706', '#fde68a', '#b45309', '#fed7aa', '#92400e', '#fef3c7'],
      saturn: ['#fcd34d', '#fde68a', '#d97706', '#fef3c7', '#eab308'],
      venus: ['#f59e0b', '#fbbf24', '#fcd34d', '#d97706', '#fde68a'],
      uranus: ['#67e8f9', '#22d3ee', '#a5f3fc', '#06b6d4'],
      neptune: ['#3b82f6', '#1d4ed8', '#60a5fa', '#2563eb', '#93c5fd'],
    };
    const bands = palettes[kind];
    ctx.fillStyle = baseColorHex;
    ctx.fillRect(0, 0, w, h);

    let y = 0;
    while (y < h) {
      const bandH = 4 + rand() * 10;
      ctx.fillStyle = bands[Math.floor(rand() * bands.length)];
      ctx.globalAlpha = 0.55 + rand() * 0.35;
      ctx.fillRect(0, y, w, bandH);
      y += bandH * 0.85;
    }
    ctx.globalAlpha = 1;

    if (kind === 'jupiter') {
      // Great Red Spot
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(w * 0.62, h * 0.63, 18, 9, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else if (kind === 'mars') {
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(124, 45, 18, 0.45)' : 'rgba(251, 146, 60, 0.35)';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 3 + rand() * 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, 7);
    ctx.fillRect(0, h - 7, w, 7);
  } else if (kind === 'io') {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 55; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#b91c1c' : i % 2 === 0 ? '#fef08a' : '#ea580c';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 3 + rand() * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'europa' || kind === 'ice') {
    ctx.fillStyle = kind === 'europa' ? '#e2e8f0' : '#bae6fd';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = kind === 'europa' ? 'rgba(180, 83, 9, 0.42)' : 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.moveTo(rand() * w, rand() * h);
      ctx.lineTo(rand() * w, rand() * h);
      ctx.stroke();
    }
  } else if (kind === 'titan') {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.fillRect(0, rand() * h, w, 5 + rand() * 8);
    }
  } else if (kind === 'pluto') {
    ctx.fillStyle = '#b89f8a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 82, 58, 0.35)' : 'rgba(231, 213, 195, 0.35)';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 4 + rand() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bright heart-like Tombaugh Regio
    ctx.fillStyle = 'rgba(245, 245, 244, 0.72)';
    ctx.beginPath();
    ctx.ellipse(w * 0.55, h * 0.52, 22, 16, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Moon, Mercury, Asteroid rock, or Custom planet
    ctx.fillStyle = baseColorHex;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 2 + rand() * 8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(15, 23, 42, 0.25)' : 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createRingTexture(tintHex = '#fde68a'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, 32);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Cassini-style gap near u=0.62
      const gap = Math.abs(u - 0.62) < 0.055 ? 0.12 : 1;
      const edgeFade = Math.sin(u * Math.PI);
      const ripple = 0.65 + 0.35 * Math.sin(u * 68);
      const alpha = Math.max(0, Math.min(0.88, edgeFade * gap * ripple));
      ctx.fillStyle = tintHex;
      ctx.globalAlpha = alpha;
      ctx.fillRect(x, 0, 1, 32);
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCrackEmissiveTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    const rand = mulberry32(9973);
    for (let i = 0; i < 24; i++) {
      let x = rand() * w;
      let y = 14 + rand() * (h - 28);
      ctx.beginPath();
      ctx.moveTo(x, y);
      const segs = 5 + Math.floor(rand() * 5);
      for (let s = 0; s < segs; s++) {
        x += (rand() - 0.35) * 28;
        y += (rand() - 0.5) * 22;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i % 3 === 0 ? '#fef08a' : '#f97316';
      ctx.lineWidth = i % 4 === 0 ? 2.6 : 1.5;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 4.2;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createRocketMeshGroup(
  variant: 'explorer' | 'small_destroyer' | 'nuclear' = 'explorer',
): THREE.Group {
  const group = new THREE.Group();

  const hullColor =
    variant === 'nuclear'
      ? '#1e293b'
      : variant === 'small_destroyer'
        ? '#475569'
        : '#e2e8f0';
  const noseColor =
    variant === 'nuclear'
      ? '#fbbf24'
      : variant === 'small_destroyer'
        ? '#f97316'
        : '#38bdf8';
  const accentColor =
    variant === 'nuclear'
      ? '#dc2626'
      : variant === 'small_destroyer'
        ? '#ef4444'
        : '#4c1d95';
  const plumeColor =
    variant === 'nuclear'
      ? '#fef08a'
      : variant === 'small_destroyer'
        ? '#fb923c'
        : '#7dd3fc';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: hullColor,
    metalness: 0.65,
    roughness: 0.25,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: noseColor,
    metalness: 0.4,
    roughness: 0.32,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.45,
    roughness: 0.35,
  });
  const plumeMat = new THREE.MeshBasicMaterial({
    color: plumeColor,
    transparent: true,
    opacity: 0.92,
  });

  const radiusScale = variant === 'nuclear' ? 1.38 : variant === 'small_destroyer' ? 1.12 : 0.95;
  const lenScale = variant === 'nuclear' ? 1.28 : 1.0;

  // Fuselage aligned along +Z (nose forward)
  const fuselage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95 * radiusScale, 1.05 * radiusScale, 4.2 * lenScale, 14),
    bodyMat,
  );
  fuselage.rotation.x = Math.PI / 2;
  group.add(fuselage);

  // Warhead / Nose cone
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.98 * radiusScale, 2.2 * lenScale, 14),
    noseMat,
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 3.15 * lenScale;
  group.add(nose);

  // Hazard collar ring for tactical/nuclear rockets
  if (variant !== 'explorer') {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06 * radiusScale, 1.06 * radiusScale, 0.55, 14),
      accentMat,
    );
    band.rotation.x = Math.PI / 2;
    band.position.z = 1.65 * lenScale;
    group.add(band);
  }

  // Engine nozzle
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6 * radiusScale, 0.85 * radiusScale, 0.9, 12),
    accentMat,
  );
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = -2.45 * lenScale;
  group.add(nozzle);

  // Glowing exhaust plume
  const plume = new THREE.Mesh(
    new THREE.ConeGeometry(0.75 * radiusScale, variant === 'nuclear' ? 3.2 : 2.4, 12),
    plumeMat,
  );
  plume.rotation.x = -Math.PI / 2;
  plume.position.z = -3.9 * lenScale;
  plume.name = 'thrusterPlume';
  group.add(plume);

  // 4 tail fins
  const finGeo = new THREE.BoxGeometry(0.16, 1.25 * radiusScale, 1.4);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(finGeo, accentMat);
    const angle = (i * Math.PI) / 2;
    fin.position.set(
      Math.cos(angle) * 1.15 * radiusScale,
      Math.sin(angle) * 1.15 * radiusScale,
      -1.55 * lenScale,
    );
    fin.rotation.z = angle + Math.PI / 2;
    group.add(fin);
  }

  return group;
}

const hotTint = new THREE.Color('#ff4500');
const coldTint = new THREE.Color('#7dd3fc');
const neutralTint = new THREE.Color('#ffffff');
const crackedTint = new THREE.Color('#fecaca');

export function applyTemperatureAppearance(
  mat: THREE.MeshStandardMaterial,
  baseTempC: number,
  currentTempC: number,
  crackEmissiveTex?: THREE.Texture | null,
  hpPercent = 100,
): void {
  const isCracked = hpPercent <= 55;

  if (currentTempC >= 180) {
    // Hot molten red-orange transition
    const t = Math.min(1, (currentTempC - Math.max(120, baseTempC)) / 1200);
    const clampedT = Math.max(0.15, t);
    mat.color.copy(neutralTint).lerp(hotTint, clampedT * 0.75);
    mat.emissiveMap = isCracked && crackEmissiveTex ? crackEmissiveTex : null;
    mat.emissive.set('#ef4444');
    mat.emissiveIntensity = Math.max(0.25 + clampedT * 1.15, isCracked ? 1.4 : 0);
  } else if (currentTempC <= -90 && currentTempC < baseTempC - 25) {
    // Deep freeze icy blue shift
    const t = Math.min(1, (baseTempC - currentTempC) / 260);
    mat.color.copy(neutralTint).lerp(coldTint, t * 0.85);
    mat.emissiveMap = isCracked && crackEmissiveTex ? crackEmissiveTex : null;
    mat.emissive.set(isCracked ? '#f97316' : '#38bdf8');
    mat.emissiveIntensity = isCracked ? 1.2 : 0.12 + t * 0.38;
  } else if (currentTempC >= baseTempC + 60) {
    const t = Math.min(1, (currentTempC - baseTempC) / 600);
    mat.color.copy(neutralTint).lerp(hotTint, t * 0.55);
    mat.emissiveMap = isCracked && crackEmissiveTex ? crackEmissiveTex : null;
    mat.emissive.set('#f97316');
    mat.emissiveIntensity = Math.max(t * 0.65, isCracked ? 1.25 : 0);
  } else if (isCracked && crackEmissiveTex) {
    // Tectonically cracked planet showing glowing magma fissures
    const severity = Math.min(1, (65 - hpPercent) / 55);
    mat.color.copy(neutralTint).lerp(crackedTint, 0.25 + severity * 0.3);
    mat.emissiveMap = crackEmissiveTex;
    mat.emissive.set('#ff5a1f');
    mat.emissiveIntensity = 1.15 + severity * 1.1;
  } else {
    mat.color.copy(neutralTint);
    mat.emissiveMap = null;
    mat.emissive.set('#000000');
    mat.emissiveIntensity = 0;
  }
}
