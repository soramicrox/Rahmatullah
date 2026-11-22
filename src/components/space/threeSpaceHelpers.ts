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

export function createRocketMeshGroup(): THREE.Group {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.6,
    roughness: 0.28,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    metalness: 0.35,
    roughness: 0.4,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#4c1d95',
    metalness: 0.45,
    roughness: 0.35,
  });
  const plumeMat = new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    transparent: true,
    opacity: 0.9,
  });

  // Fuselage aligned along +Z (nose forward)
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 4.2, 14), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  group.add(fuselage);

  // Nose cone
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.1, 14), noseMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 3.15;
  group.add(nose);

  // Engine nozzle
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 0.9, 12), accentMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = -2.45;
  group.add(nozzle);

  // Glowing exhaust plume
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.4, 12), plumeMat);
  plume.rotation.x = -Math.PI / 2;
  plume.position.z = -3.9;
  plume.name = 'thrusterPlume';
  group.add(plume);

  // 4 tail fins
  const finGeo = new THREE.BoxGeometry(0.14, 1.2, 1.35);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(finGeo, noseMat);
    const angle = (i * Math.PI) / 2;
    fin.position.set(Math.cos(angle) * 1.15, Math.sin(angle) * 1.15, -1.55);
    fin.rotation.z = angle + Math.PI / 2;
    group.add(fin);
  }

  return group;
}

const hotTint = new THREE.Color('#ff4500');
const coldTint = new THREE.Color('#7dd3fc');
const neutralTint = new THREE.Color('#ffffff');

export function applyTemperatureAppearance(
  mat: THREE.MeshStandardMaterial,
  baseTempC: number,
  currentTempC: number,
): void {
  if (currentTempC >= 180) {
    // Hot molten red-orange transition
    const t = Math.min(1, (currentTempC - Math.max(120, baseTempC)) / 1200);
    const clampedT = Math.max(0.15, t);
    mat.color.copy(neutralTint).lerp(hotTint, clampedT * 0.75);
    mat.emissive.set('#ef4444');
    mat.emissiveIntensity = 0.25 + clampedT * 1.15;
  } else if (currentTempC <= -90 && currentTempC < baseTempC - 25) {
    // Deep freeze icy blue shift
    const t = Math.min(1, (baseTempC - currentTempC) / 260);
    mat.color.copy(neutralTint).lerp(coldTint, t * 0.85);
    mat.emissive.set('#38bdf8');
    mat.emissiveIntensity = 0.12 + t * 0.38;
  } else if (currentTempC >= baseTempC + 60) {
    const t = Math.min(1, (currentTempC - baseTempC) / 600);
    mat.color.copy(neutralTint).lerp(hotTint, t * 0.55);
    mat.emissive.set('#f97316');
    mat.emissiveIntensity = t * 0.65;
  } else {
    mat.color.copy(neutralTint);
    mat.emissive.set('#000000');
    mat.emissiveIntensity = 0;
  }
}
