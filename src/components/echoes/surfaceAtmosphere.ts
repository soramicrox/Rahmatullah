import * as THREE from 'three';
import type {SurfaceProfile} from './surfaceWorldData';

/**
 * Generates a per-planet PMREM environment map matched to each world's sky,
 * horizon, sun glare, and ground bounce so metallic ships, armor, and crystals
 * reflect the actual planet they're standing on!
 */
export function createPlanetEnvironment(
  renderer: THREE.WebGLRenderer,
  profile: SurfaceProfile,
  bodyId: string,
  sunDir: THREE.Vector3,
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const zenith = new THREE.Color(bodyId === 'elysia-prime' ? '#4B96E8' : profile.skyColor);
  const horizon = new THREE.Color(bodyId === 'elysia-prime' ? '#B8E0FA' : profile.fogColor);
  const ground = new THREE.Color(profile.midColor).multiplyScalar(0.45);
  envScene.background = horizon.clone().multiplyScalar(0.55);

  const disposables: {dispose: () => void}[] = [];

  // Upper sky hemisphere (pure MeshBasicMaterial — zero shader NaN risk inside PMREM on mobile GPUs!)
  const skyGeo = new THREE.SphereGeometry(20, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const skyMat = new THREE.MeshBasicMaterial({
    color: zenith.clone().lerp(horizon, 0.35).multiplyScalar(0.75),
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));
  disposables.push(skyGeo, skyMat);

  // Lower ground bounce hemisphere
  const gGeo = new THREE.SphereGeometry(20, 16, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
  const gMat = new THREE.MeshBasicMaterial({
    color: profile.isLava ? new THREE.Color('#B84A14') : ground,
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(gGeo, gMat));
  disposables.push(gGeo, gMat);

  // Soft horizon ring tint
  const ringGeo = new THREE.CylinderGeometry(18, 18, 5, 16, 1, true);
  const ringMat = new THREE.MeshBasicMaterial({
    color: horizon.clone().multiplyScalar(0.8),
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(ringGeo, ringMat));
  disposables.push(ringGeo, ringMat);

  // Balanced gentle sun highlight sphere (no blinding HDR spike that washes out Aether's white armor)
  const sunGeo = new THREE.SphereGeometry(2.6, 12, 12);
  const sunMat = new THREE.MeshBasicMaterial({color: '#FFECC2'});
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.position.copy(sunDir).normalize().multiplyScalar(14);
  envScene.add(sunMesh);
  disposables.push(sunGeo, sunMat);

  // Subtle cyan crystal bounce on Nyxia
  if (profile.hasCrystals) {
    const bGeo = new THREE.SphereGeometry(4.5, 12, 8);
    const bMat = new THREE.MeshBasicMaterial({color: '#1E6F9F'});
    const bMesh = new THREE.Mesh(bGeo, bMat);
    bMesh.position.set(-8, -9, -6);
    envScene.add(bMesh);
    disposables.push(bGeo, bMat);
  }

  const envRT = pmrem.fromScene(envScene, 0.05);
  disposables.forEach((d) => d.dispose());
  pmrem.dispose();
  return envRT.texture;
}

export function createGlowSpriteTexture(inner: string, mid: string, outer: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.28, mid);
  grad.addColorStop(0.62, outer);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(5, 10, 18, 0.58)');
  grad.addColorStop(0.55, 'rgba(5, 10, 18, 0.24)');
  grad.addColorStop(1, 'rgba(5, 10, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Fake Volumetric Light Shaft / God-Ray Cone (Additive Fresnel fade — zero raymarching cost!).
 */
export function createVolumetricBeam(
  colorHex: string,
  radiusTop: number,
  radiusBottom: number,
  height: number,
  opacity = 0.24,
): {mesh: THREE.Mesh; mat: THREE.ShaderMaterial; geo: THREE.BufferGeometry} {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 20, 1, true);
  geo.translate(0, height * 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uColor: {value: new THREE.Color(colorHex)},
      uOpacity: {value: opacity},
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float edge = pow(max(0.0001, abs(dot(normalize(vNormal), normalize(vViewPos)))), 1.75);
        float vFade = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.32, 1.0, vUv.y));
        float shimmer = 0.86 + 0.14 * sin(vUv.y * 12.0 - uTime * 2.2 + vUv.x * 6.2831);
        float alpha = edge * vFade * shimmer * uOpacity;
        gl_FragColor = vec4(uColor * 1.15, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return {mesh, mat, geo};
}

/**
 * Single-draw-call GPU ambient particle system wrapping smoothly around uPlayerPos.
 * - elysia-prime: warm floating golden pollen / meadow firefly motes
 * - nyxia-crystal: rising bioluminescent cyan/violet spores
 * - pyroclast: swirling fiery embers & ash
 * - mars: wind-swept terracotta dust
 * - moon / mercury: subtle low-gravity shimmering regolith motes
 */
export function createAmbientParticleSystem(
  scene: THREE.Scene,
  profile: SurfaceProfile,
  bodyId: string,
  quality: 'low' | 'medium' | 'high',
) {
  const count = quality === 'high' ? 420 : quality === 'medium' ? 240 : 90;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);

  const boxW = bodyId === 'mars' ? 68 : 54;
  const boxH = profile.isLava ? 26 : 18;

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * boxW;
    positions[i * 3 + 1] = Math.random() * boxH;
    positions[i * 3 + 2] = (Math.random() - 0.5) * boxW;
    seeds[i * 3] = Math.random();
    seeds[i * 3 + 1] = 0.5 + Math.random() * 1.1;
    seeds[i * 3 + 2] = Math.random() * Math.PI * 2;
  }

  let colorA = '#FEF3C7';
  let colorB = '#FDE047';
  let drift = new THREE.Vector3(0.55, 0.35, 0.3);
  let ptSize = 5.5;
  let additive = true;

  if (bodyId === 'nyxia-crystal') {
    colorA = '#38BDF8';
    colorB = '#E879F9';
    drift = new THREE.Vector3(0.25, 0.85, 0.2);
    ptSize = 7.0;
  } else if (profile.isLava) {
    colorA = '#FDBA74';
    colorB = '#EF4444';
    drift = new THREE.Vector3(0.65, 2.35, 0.35);
    ptSize = 6.2;
  } else if (bodyId === 'mars') {
    colorA = '#FDBA74';
    colorB = '#C2410C';
    drift = new THREE.Vector3(4.8, 0.18, 1.4);
    ptSize = 4.6;
    additive = false;
  } else if (bodyId === 'moon' || bodyId === 'mercury') {
    colorA = '#E2E8F0';
    colorB = '#94A3B8';
    drift = new THREE.Vector3(0.18, 0.22, -0.15);
    ptSize = 3.2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uPlayerPos: {value: new THREE.Vector3()},
      uBoxSize: {value: new THREE.Vector3(boxW, boxH, boxW)},
      uDrift: {value: drift},
      uColorA: {value: new THREE.Color(colorA)},
      uColorB: {value: new THREE.Color(colorB)},
      uSize: {value: ptSize},
      uAlpha: {value: bodyId === 'moon' || bodyId === 'mercury' ? 0.38 : 0.82},
    },
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uTime;
      uniform vec3 uPlayerPos;
      uniform vec3 uBoxSize;
      uniform vec3 uDrift;
      uniform float uSize;
      varying float vMix;
      varying float vFade;

      void main() {
        vec3 p = position + uDrift * uTime * aSeed.y;
        p.x += sin(uTime * 0.9 + aSeed.z) * 1.4;
        p.z += cos(uTime * 0.75 + aSeed.z * 1.3) * 1.4;

        // GPU wrap around player position so zero CPU updates needed!
        vec3 rel = p - uPlayerPos;
        rel.x = mod(rel.x + uBoxSize.x * 0.5, uBoxSize.x) - uBoxSize.x * 0.5;
        rel.z = mod(rel.z + uBoxSize.z * 0.5, uBoxSize.z) - uBoxSize.z * 0.5;
        rel.y = mod(rel.y, uBoxSize.y) - 1.5;

        vec3 worldPos = uPlayerPos + rel;
        vMix = aSeed.x;
        float hNorm = clamp((rel.y + 1.5) / uBoxSize.y, 0.0, 1.0);
        float edgeDist = max(abs(rel.x) / (uBoxSize.x * 0.5), abs(rel.z) / (uBoxSize.z * 0.5));
        float twinkle = 0.65 + 0.35 * sin(uTime * (1.8 + aSeed.x * 2.5) + aSeed.z);
        vFade = smoothstep(0.0, 0.16, hNorm) * (1.0 - smoothstep(0.76, 1.0, hNorm)) * (1.0 - smoothstep(0.72, 1.0, edgeDist)) * twinkle;

        vec4 mv = modelViewMatrix * vec4(worldPos, 1.0);
        gl_PointSize = clamp(uSize * (16.0 / max(2.0, -mv.z)) * (0.7 + aSeed.x * 0.7), 1.5, 16.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uAlpha;
      varying float vMix;
      varying float vFade;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float soft = pow(max(0.0001, 1.0 - d * 2.0), 1.75);
        vec3 col = mix(uColorA, uColorB, vMix);
        gl_FragColor = vec4(col * 1.15, soft * vFade * uAlpha);
      }
    `,
    transparent: true,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  return {
    points,
    update: (elapsed: number, playerPos: THREE.Vector3, enabled: boolean) => {
      points.visible = enabled;
      if (!enabled) return;
      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uPlayerPos.value.copy(playerPos);
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Shimmering sky-high Aurora Borealis ribbons for exotic crystal worlds (nyxia-crystal).
 */
export function createAuroraSkyRibbons(scene: THREE.Scene) {
  const geo = new THREE.CylinderGeometry(580, 620, 260, 64, 1, true, 0.2, Math.PI * 1.45);
  const mat = new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}},
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wave = sin(vUv.x * 10.0 + uTime * 0.45) * 28.0 + cos(vUv.x * 17.0 - uTime * 0.3) * 14.0;
        p.x += wave;
        p.z += cos(vUv.x * 8.0 + uTime * 0.35) * 20.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        float bands =
          pow(max(0.0001, 0.5 + 0.5 * sin(vUv.x * 28.0 + uTime * 0.65)), 2.5) * 0.65 +
          pow(max(0.0001, 0.5 + 0.5 * sin(vUv.x * 46.0 - uTime * 0.9)), 3.0) * 0.45;
        float vMask = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.52, 1.0, vUv.y));
        float endFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
        vec3 col = mix(vec3(0.16, 0.95, 0.78), vec3(0.68, 0.32, 1.0), smoothstep(0.15, 0.78, vUv.y));
        float alpha = bands * vMask * endFade * 0.42;
        gl_FragColor = vec4(col * 1.15, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 290, -140);
  mesh.rotation.y = -0.35;
  scene.add(mesh);
  return {mesh, mat, geo};
}

/**
 * Iconic sky landmarks (ringed exoplanet on Elysia/Nyxia, twin moons on Mars)
 * blended cleanly into atmospheric haze for cinematic scale!
 */
export function createSkyLandmarks(
  scene: THREE.Scene,
  bodyId: string,
  sunDir: THREE.Vector3,
  disposables: {dispose: () => void}[],
) {
  if (bodyId === 'elysia-prime' || bodyId === 'nyxia-crystal') {
    const isNyxia = bodyId === 'nyxia-crystal';
    const grp = new THREE.Group();
    grp.position.set(isNyxia ? -260 : 320, isNyxia ? 260 : 280, -680);
    grp.rotation.z = isNyxia ? 0.38 : -0.28;
    grp.rotation.x = 0.22;

    const pGeo = new THREE.SphereGeometry(isNyxia ? 92 : 76, 32, 24);
    const pMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: {value: sunDir.clone().normalize()},
        uColA: {value: new THREE.Color(isNyxia ? '#5B21B6' : '#DCEEFB')},
        uColB: {value: new THREE.Color(isNyxia ? '#06B6D4' : '#93C5FD')},
        uHaze: {value: new THREE.Color(isNyxia ? '#2E1065' : '#9AD4F7')},
      },
      vertexShader: `
        varying vec3 vN;
        varying vec3 vLocal;
        void main() {
          vN = normalize(mat3(modelMatrix) * normal);
          vLocal = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform vec3 uColA;
        uniform vec3 uColB;
        uniform vec3 uHaze;
        varying vec3 vN;
        varying vec3 vLocal;
        void main() {
          float bands = 0.5 + 0.5 * sin(vLocal.y * 18.0 + sin(vLocal.x * 6.0) * 0.4);
          vec3 surf = mix(uColA, uColB, bands);
          float lit = smoothstep(-0.18, 0.45, dot(normalize(vN), normalize(uSunDir)));
          vec3 col = mix(uHaze * 0.55, surf, 0.25 + lit * 0.72);
          col = mix(col, uHaze, 0.32);
          gl_FragColor = vec4(col, 0.86);
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    grp.add(new THREE.Mesh(pGeo, pMat));

    const rGeo = new THREE.RingGeometry(isNyxia ? 116 : 96, isNyxia ? 185 : 148, 64);
    rGeo.rotateX(Math.PI / 2);
    const rMat = new THREE.ShaderMaterial({
      uniforms: {
        uTint: {value: new THREE.Color(isNyxia ? '#67E8F9' : '#EFF6FF')},
      },
      vertexShader: `
        varying float vR;
        void main() {
          vR = length(position.xz);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTint;
        varying float vR;
        void main() {
          float stripes = 0.55 + 0.45 * sin(vR * 0.65);
          float edge = smoothstep(95.0, 108.0, vR) * (1.0 - smoothstep(138.0, 185.0, vR));
          gl_FragColor = vec4(uTint, stripes * edge * 0.42);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    grp.add(new THREE.Mesh(rGeo, rMat));
    scene.add(grp);
    disposables.push(pGeo, pMat, rGeo, rMat);
  } else if (bodyId === 'mars') {
    const mGeo = new THREE.SphereGeometry(24, 20, 16);
    const mMat = new THREE.MeshBasicMaterial({color: '#C78A6B', transparent: true, opacity: 0.72});
    const m1 = new THREE.Mesh(mGeo, mMat);
    m1.position.set(-220, 220, -600);
    m1.scale.set(1.15, 0.88, 1.0);
    const m2 = new THREE.Mesh(mGeo, mMat);
    m2.position.set(180, 160, -620);
    m2.scale.setScalar(0.42);
    scene.add(m1, m2);
    disposables.push(mGeo, mMat);
  }
}

/**
 * Ring-buffered dust / splash puff system spawned beneath the player when
 * running, jumping, or landing with the jetpack!
 */
export function createFootstepDustSystem(scene: THREE.Scene, profile: SurfaceProfile, bodyId: string) {
  const max = 48;
  const pos = new Float32Array(max * 3);
  const life = new Float32Array(max);
  const vel = new Float32Array(max * 3);
  const sizes = new Float32Array(max);

  for (let i = 0; i < max; i++) {
    pos[i * 3 + 1] = -9999;
    life[i] = 0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  let dustColor = '#E2E8F0';
  if (bodyId === 'elysia-prime') dustColor = '#E7F5DC';
  else if (bodyId === 'mars') dustColor = '#EA906C';
  else if (profile.isLava) dustColor = '#FDBA74';
  else if (bodyId === 'nyxia-crystal') dustColor = '#7DD3FC';

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: {value: new THREE.Color(dustColor)},
    },
    vertexShader: `
      attribute float aLife;
      attribute float aSize;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (1.0 + (1.0 - aLife) * 2.2) * (12.0 / max(1.5, -mv.z)), 0.0, 28.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vLife;
      void main() {
        if (vLife <= 0.01) discard;
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float soft = pow(max(0.0001, 1.0 - d * 2.0), 1.5);
        gl_FragColor = vec4(uColor, soft * vLife * 0.55);
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  let cursor = 0;
  const spawn = (x: number, y: number, z: number, count = 1, burst = 1.0) => {
    for (let k = 0; k < count; k++) {
      const i = cursor;
      cursor = (cursor + 1) % max;
      pos[i * 3] = x + (Math.random() - 0.5) * 0.55;
      pos[i * 3 + 1] = y + 0.16;
      pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.55;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.5 + Math.random() * 1.1) * burst;
      vel[i * 3] = Math.cos(ang) * spd;
      vel[i * 3 + 1] = 0.65 + Math.random() * 0.9 * burst;
      vel[i * 3 + 2] = Math.sin(ang) * spd;
      life[i] = 1.0;
      sizes[i] = (4.5 + Math.random() * 3.5) * Math.min(1.4, burst);
    }
  };

  const update = (dt: number) => {
    let anyDirty = false;
    for (let i = 0; i < max; i++) {
      if (life[i] <= 0) continue;
      anyDirty = true;
      life[i] = Math.max(0, life[i] - dt * 1.45);
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      vel[i * 3] *= 0.94;
      vel[i * 3 + 2] *= 0.94;
      if (life[i] <= 0) pos[i * 3 + 1] = -9999;
    }
    if (anyDirty) {
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aLife.needsUpdate = true;
      geo.attributes.aSize.needsUpdate = true;
    }
  };

  return {
    spawn,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
