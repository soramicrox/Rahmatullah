import {Constants} from '@babylonjs/core/Engines/constants';
import {Effect} from '@babylonjs/core/Materials/effect';
import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import type {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {Color3, Color4} from '@babylonjs/core/Maths/math.color';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import '@babylonjs/core/Particles/webgl2ParticleSystem';
import {GPUParticleSystem} from '@babylonjs/core/Particles/gpuParticleSystem';
import {ParticleSystem} from '@babylonjs/core/Particles/particleSystem';
import type {Scene} from '@babylonjs/core/scene';

let shadersRegistered = false;

function registerMyrenthiaShaders(): void {
  if (shadersRegistered) return;
  shadersRegistered = true;

  // 1. Atmospheric Scattering Sky Dome (Rayleigh + Mie approximation + drifting fBM clouds + night stars)
  Effect.ShadersStore['myrenthiaSkyVertexShader'] = `
    precision highp float;
    attribute vec3 position;
    uniform mat4 worldViewProjection;
    varying vec3 vLocalDir;
    void main() {
      vLocalDir = normalize(position);
      gl_Position = worldViewProjection * vec4(position, 1.0);
    }
  `;

  Effect.ShadersStore['myrenthiaSkyFragmentShader'] = `
    precision highp float;
    varying vec3 vLocalDir;
    uniform vec3 uSunDir;
    uniform float uTime;
    uniform float uDayFactor;
    uniform float uGoldenFactor;
    uniform vec3 uHorizonTint;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        v += amp * vnoise(p);
        p *= 2.04;
        amp *= 0.5;
      }
      return v;
    }

    void main() {
      vec3 dir = normalize(vLocalDir);
      vec3 sunD = normalize(uSunDir);
      float elev = clamp(dir.y, 0.0, 1.0);

      // Rayleigh sky gradient (zenith -> horizon)
      vec3 dayZenith = vec3(0.18, 0.42, 0.78);
      vec3 dayHorizon = mix(vec3(0.68, 0.80, 0.92), uHorizonTint, 0.35);
      vec3 goldenZenith = vec3(0.18, 0.24, 0.46);
      vec3 goldenHorizon = vec3(0.96, 0.54, 0.28);
      vec3 nightZenith = vec3(0.02, 0.04, 0.09);
      vec3 nightHorizon = vec3(0.07, 0.11, 0.19);

      vec3 zenith = mix(nightZenith, dayZenith, uDayFactor);
      zenith = mix(zenith, goldenZenith, uGoldenFactor * 0.85);
      vec3 horizon = mix(nightHorizon, dayHorizon, uDayFactor);
      horizon = mix(horizon, goldenHorizon, uGoldenFactor * 0.92);

      float optical = pow(1.0 - elev, 2.6);
      vec3 sky = mix(zenith, horizon, optical);

      // Mie forward scattering halo & crisp sun disc
      float mu = max(dot(dir, sunD), 0.0);
      float mieHalo = pow(mu, 10.0) * (0.28 + uGoldenFactor * 0.55) * (0.25 + uDayFactor * 0.75);
      float mieSun = pow(mu, 220.0) * (0.9 + uGoldenFactor * 0.45) * clamp(uDayFactor + uGoldenFactor, 0.0, 1.0);
      vec3 sunCol = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.96, 0.84), clamp(uDayFactor - uGoldenFactor * 0.65, 0.0, 1.0));
      sky += sunCol * (mieHalo + mieSun * 1.4);

      // Crisp night star field (fades in smoothly after dusk)
      float nightMask = clamp(1.0 - uDayFactor * 1.15 - uGoldenFactor * 0.8, 0.0, 1.0);
      if (nightMask > 0.02 && dir.y > 0.08) {
        vec2 starUv = floor(dir.xz / (dir.y + 0.18) * 95.0);
        float s = hash(starUv);
        if (s > 0.9965) {
          float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + s * 120.0);
          sky += vec3(0.86, 0.92, 1.0) * nightMask * twinkle * smoothstep(0.08, 0.35, dir.y);
        }
      }

      // Lightweight drifting sky-dome cloud deck (no 3D raymarching!)
      if (dir.y > 0.02) {
        vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.35 + vec2(uTime * 0.011, uTime * 0.005);
        float c1 = fbm(cloudUv);
        float c2 = fbm(cloudUv * 2.1 - vec2(uTime * 0.007, -uTime * 0.004));
        float density = smoothstep(0.51, 0.78, c1 * 0.74 + c2 * 0.26);
        density *= smoothstep(0.02, 0.22, dir.y) * smoothstep(0.98, 0.62, dir.y * 0.4);

        vec3 cloudBase = mix(vec3(0.11, 0.14, 0.22), vec3(0.95, 0.96, 0.98), uDayFactor);
        cloudBase = mix(cloudBase, vec3(0.98, 0.76, 0.58), uGoldenFactor * 0.75);
        float silverLining = pow(mu, 6.0) * (0.4 + uGoldenFactor * 0.6);
        vec3 cloudCol = cloudBase + sunCol * silverLining * 0.55;
        sky = mix(sky, cloudCol, density * (0.58 + uDayFactor * 0.22));
      }

      // Soft ground-horizon blend below y=0
      if (dir.y < 0.0) {
        sky = mix(horizon, horizon * 0.45, clamp(-dir.y * 5.0, 0.0, 1.0));
      }

      gl_FragColor = vec4(sky, 1.0);
    }
  `;

  // 2. Flow-Map Moat Water Shader (dual-phase UV distortion + Fresnel reflection + sun glints)
  Effect.ShadersStore['myrenthiaWaterVertexShader'] = `
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    uniform mat4 world;
    uniform mat4 worldViewProjection;
    varying vec2 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = uv;
      vec4 wp = world * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = worldViewProjection * wp;
    }
  `;

  Effect.ShadersStore['myrenthiaWaterFragmentShader'] = `
    precision highp float;
    varying vec2 vUv;
    varying vec3 vWorldPos;
    uniform sampler2D uFlowMap;
    uniform float uTime;
    uniform vec3 uSunDir;
    uniform vec3 uCameraPos;
    uniform vec3 uSkyColor;
    uniform float uDayFactor;

    float wavePattern(vec2 p) {
      float w1 = sin(p.x * 16.0 + p.y * 7.0) * 0.5 + 0.5;
      float w2 = sin(p.x * 9.0 - p.y * 19.0) * 0.5 + 0.5;
      return (w1 * 0.55 + w2 * 0.45);
    }

    void main() {
      vec2 flowUv = vUv * vec2(4.5, 1.15);
      vec2 flow = (texture2D(uFlowMap, flowUv).rg * 2.0 - 1.0) * 0.14;

      // Dual-phase flow blending prevents stretching artifacts forever
      float phase0 = fract(uTime * 0.18);
      float phase1 = fract(uTime * 0.18 + 0.5);
      float blend = abs((0.5 - phase0) / 0.5);

      float r0 = wavePattern(flowUv * 1.4 - flow * phase0 * 3.0);
      float r1 = wavePattern(flowUv * 1.4 - flow * phase1 * 3.0 + vec2(0.41, 0.23));
      float ripple = mix(r0, r1, blend);

      vec3 normal = normalize(vec3((ripple - 0.5) * 0.28, 1.0, (r0 - r1) * 0.22));
      vec3 viewDir = normalize(uCameraPos - vWorldPos);
      vec3 sunD = normalize(uSunDir);

      float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.4);
      vec3 deepCol = mix(vec3(0.03, 0.07, 0.12), vec3(0.07, 0.22, 0.29), uDayFactor);
      vec3 shallowCol = mix(vec3(0.05, 0.12, 0.18), vec3(0.16, 0.42, 0.48), uDayFactor);
      vec3 waterCol = mix(deepCol, shallowCol, ripple * 0.55);
      waterCol = mix(waterCol, uSkyColor, fresnel * 0.65);

      // Sun specular sparkle
      vec3 halfV = normalize(viewDir + sunD);
      float spec = pow(max(dot(normal, halfV), 0.0), 96.0) * (0.25 + uDayFactor * 0.95);
      waterCol += vec3(1.0, 0.92, 0.72) * spec;

      // Soft bank foam along north & south moat edges
      float edgeDist = min(vUv.y, 1.0 - vUv.y);
      float foam = smoothstep(0.13, 0.01, edgeDist + (ripple - 0.5) * 0.05);
      waterCol = mix(waterCol, mix(vec3(0.28, 0.36, 0.44), vec3(0.84, 0.9, 0.92), uDayFactor), foam * 0.48);

      gl_FragColor = vec4(waterCol, 0.88);
    }
  `;

  // 3. Drifting Ground Mist Shader hugging the castle walls
  Effect.ShadersStore['myrenthiaMistVertexShader'] = `
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    uniform mat4 worldViewProjection;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = worldViewProjection * vec4(position, 1.0);
    }
  `;

  Effect.ShadersStore['myrenthiaMistFragmentShader'] = `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec3 uColor;
    uniform float uOpacity;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    float n(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }

    void main() {
      float m1 = n(vUv * vec2(7.0, 2.5) + vec2(uTime * 0.06, uTime * 0.02));
      float m2 = n(vUv * vec2(13.0, 4.0) - vec2(uTime * 0.04, -uTime * 0.015));
      float density = smoothstep(0.32, 0.85, m1 * 0.65 + m2 * 0.35);
      float edgeFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
      float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
      gl_FragColor = vec4(uColor, density * edgeFade * sideFade * uOpacity);
    }
  `;

  // 4. Lightweight Volumetric God Ray / Light Shaft Shader
  Effect.ShadersStore['myrenthiaGodRayVertexShader'] = `
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    uniform mat4 worldViewProjection;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = worldViewProjection * vec4(position, 1.0);
    }
  `;

  Effect.ShadersStore['myrenthiaGodRayFragmentShader'] = `
    precision highp float;
    varying vec2 vUv;
    uniform vec3 uColor;
    uniform float uIntensity;
    void main() {
      float horiz = sin(vUv.x * 3.14159265);
      horiz = pow(max(horiz, 0.0), 1.8);
      float vert = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
      float alpha = horiz * vert * uIntensity;
      gl_FragColor = vec4(uColor * alpha, alpha);
    }
  `;
}

export interface MyrenthiaShowcaseRig {
  update: (elapsed: number, sunDir: Vector3, dayF: number, goldenF: number, skyCol: Color3, camPos: Vector3) => void;
  setActiveInterior: (inside: boolean) => void;
  dispose: () => void;
}

export function createMyrenthiaShowcase(
  scene: Scene,
  flowMapTex: Texture,
  isTouch: boolean,
): MyrenthiaShowcaseRig {
  registerMyrenthiaShaders();

  const disposables: Array<{dispose: () => void}> = [];
  const root = new TransformNode('visual-showcase', scene);

  // 1. Atmospheric Scattering Sky Dome (Rayleigh + Mie + Drifting fBM Clouds + Stars)
  const skyDome = MeshBuilder.CreateSphere(
    'sky-dome',
    {diameter: 560, segments: isTouch ? 18 : 24},
    scene,
  );
  skyDome.infiniteDistance = true;
  skyDome.isPickable = false;
  skyDome.parent = root;
  const skyMat = new ShaderMaterial(
    'mat-sky-scatter',
    scene,
    {vertex: 'myrenthiaSky', fragment: 'myrenthiaSky'},
    {
      attributes: ['position'],
      uniforms: ['worldViewProjection', 'uSunDir', 'uTime', 'uDayFactor', 'uGoldenFactor', 'uHorizonTint'],
    },
  );
  skyMat.backFaceCulling = false;
  skyMat.disableDepthWrite = true;
  skyMat.setVector3('uSunDir', new Vector3(0.45, 0.6, -0.4));
  skyMat.setFloat('uTime', 0);
  skyMat.setFloat('uDayFactor', 0.65);
  skyMat.setFloat('uGoldenFactor', 0.65);
  skyMat.setColor3('uHorizonTint', new Color3(0.84, 0.72, 0.62));
  skyDome.material = skyMat;
  disposables.push(skyMat, skyDome);

  // 2. Flowing Moat Water outside South Wall (bridge crosses x = [-5.8, 5.8])
  const moatMat = new ShaderMaterial(
    'mat-moat-flow',
    scene,
    {vertex: 'myrenthiaWater', fragment: 'myrenthiaWater'},
    {
      attributes: ['position', 'uv'],
      uniforms: ['world', 'worldViewProjection', 'uFlowMap', 'uTime', 'uSunDir', 'uCameraPos', 'uSkyColor', 'uDayFactor'],
      needAlphaBlending: true,
    },
  );
  moatMat.setTexture('uFlowMap', flowMapTex);
  moatMat.setFloat('uTime', 0);
  moatMat.setVector3('uSunDir', new Vector3(0.45, 0.7, -0.4));
  moatMat.setVector3('uCameraPos', new Vector3(0, 10, 40));
  moatMat.setColor3('uSkyColor', new Color3(0.68, 0.78, 0.9));
  moatMat.setFloat('uDayFactor', 0.7);
  disposables.push(moatMat);

  const moat = MeshBuilder.CreateGround('castle-moat-water', {width: 158, height: 9.2}, scene);
  moat.position.set(0, -0.02, 41.2);
  moat.material = moatMat;
  moat.receiveShadows = false;
  moat.isPickable = false;
  moat.parent = root;
  disposables.push(moat);

  // 3. Drifting Ground Mist hugging the castle walls & moat valley
  const mistMat = new ShaderMaterial(
    'mat-ground-mist',
    scene,
    {vertex: 'myrenthiaMist', fragment: 'myrenthiaMist'},
    {
      attributes: ['position', 'uv'],
      uniforms: ['worldViewProjection', 'uTime', 'uColor', 'uOpacity'],
      needAlphaBlending: true,
    },
  );
  mistMat.disableDepthWrite = true;
  mistMat.backFaceCulling = false;
  mistMat.setFloat('uTime', 0);
  mistMat.setColor3('uColor', new Color3(0.84, 0.8, 0.72));
  mistMat.setFloat('uOpacity', 0.34);
  disposables.push(mistMat);

  const mistMeshes: Mesh[] = [];
  const mistCoords: Array<[number, number, number, number, number]> = [
    [0, 0.65, 45.5, 130, 0],
    [-64, 0.95, 2.0, 96, Math.PI / 2],
    [64, 0.95, 2.0, 96, Math.PI / 2],
  ];
  mistCoords.forEach(([mx, my, mz, w, rotY], i) => {
    const plane = MeshBuilder.CreateGround(`ground-mist-${i}`, {width: w, height: 14}, scene);
    plane.position.set(mx, my, mz);
    plane.rotation.y = rotY;
    plane.material = mistMat;
    plane.isPickable = false;
    plane.parent = root;
    mistMeshes.push(plane);
    disposables.push(plane);
  });

  // 4. Lightweight Volumetric Light Shafts (Additive crossed billboard planes)
  const rayMat = new ShaderMaterial(
    'mat-god-ray',
    scene,
    {vertex: 'myrenthiaGodRay', fragment: 'myrenthiaGodRay'},
    {
      attributes: ['position', 'uv'],
      uniforms: ['worldViewProjection', 'uColor', 'uIntensity'],
      needAlphaBlending: true,
    },
  );
  rayMat.alphaMode = Constants.ALPHA_ADD;
  rayMat.disableDepthWrite = true;
  rayMat.backFaceCulling = false;
  rayMat.setColor3('uColor', new Color3(1.0, 0.82, 0.52));
  rayMat.setFloat('uIntensity', 0.14);
  disposables.push(rayMat);

  const rayAnchors: TransformNode[] = [];
  const shaftSpecs: Array<[number, number, number, number, number]> = [
    [0, 12, 34, 9.5, 26], // South Gatehouse shaft
    [-16, 15, -24, 11.5, 34], // West Keep spire shaft
    [16, 15, -24, 11.5, 34], // East Keep spire shaft
  ];
  if (!isTouch) {
    shaftSpecs.push([0, 16, 4.0, 13, 30]); // Central town fountain beam
  }
  shaftSpecs.forEach(([rx, ry, rz, w, h], i) => {
    const anchor = new TransformNode(`godray-${i}`, scene);
    anchor.position.set(rx, ry, rz);
    anchor.rotation.z = 0.34;
    anchor.rotation.x = 0.12;
    anchor.parent = root;
    for (let c = 0; c < 2; c += 1) {
      const p = MeshBuilder.CreatePlane(`godray-p-${i}-${c}`, {width: w, height: h}, scene);
      p.rotation.y = c === 0 ? 0.35 : 0.35 + Math.PI / 2;
      p.material = rayMat;
      p.isPickable = false;
      p.parent = anchor;
      disposables.push(p);
    }
    rayAnchors.push(anchor);
  });

  return {
    update: (elapsed, sunDir, dayF, goldenF, skyCol, camPos) => {
      const invSun = sunDir.scale(-1).normalize();
      skyMat.setFloat('uTime', elapsed);
      skyMat.setVector3('uSunDir', invSun);
      skyMat.setFloat('uDayFactor', dayF);
      skyMat.setFloat('uGoldenFactor', goldenF);
      skyMat.setColor3('uHorizonTint', skyCol);

      moatMat.setFloat('uTime', elapsed);
      moatMat.setVector3('uSunDir', invSun);
      moatMat.setVector3('uCameraPos', camPos);
      moatMat.setColor3('uSkyColor', skyCol);
      moatMat.setFloat('uDayFactor', dayF);

      mistMat.setFloat('uTime', elapsed);
      mistMat.setColor3(
        'uColor',
        new Color3(
          skyCol.r * 0.85 + 0.12,
          skyCol.g * 0.85 + 0.12,
          skyCol.b * 0.88 + 0.12,
        ),
      );
      mistMat.setFloat('uOpacity', 0.16 + goldenF * 0.18 + (1 - dayF) * 0.12);

      // God rays peak dramatically at Dawn & Golden Hour, vanish cleanly at deep night
      const rayStrength = (goldenF * 0.16 + dayF * 0.065) * (isTouch ? 0.85 : 1.0);
      rayMat.setFloat('uIntensity', rayStrength);
      rayMat.setColor3(
        'uColor',
        new Color3(1.0, 0.72 + dayF * 0.22 - goldenF * 0.12, 0.42 + dayF * 0.34 - goldenF * 0.18),
      );
      const tilt = Math.max(-0.55, Math.min(0.55, -invSun.x * 0.65));
      for (let i = 0; i < rayAnchors.length; i += 1) {
        rayAnchors[i].rotation.z = tilt;
      }
    },
    setActiveInterior: (inside) => {
      skyDome.setEnabled(!inside);
      moat.setEnabled(!inside);
      mistMeshes.forEach((m) => m.setEnabled(!inside));
      rayAnchors.forEach((a) => a.setEnabled(!inside));
    },
    dispose: () => {
      for (const d of disposables) {
        try {
          d.dispose();
        } catch {
          // Safe cleanup on unmount.
        }
      }
      root.dispose();
    },
  };
}

/** Places a subtle baked ambient occlusion darkening strip flush against the base of a wall */
export function addWallGroundAO(
  scene: Scene,
  parent: TransformNode,
  aoMat: StandardMaterial,
  name: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  rotY: number,
): Mesh {
  const strip = MeshBuilder.CreateGround(name, {width, height: depth}, scene);
  strip.position.set(x, 0.025, z);
  strip.rotation.y = rotY;
  strip.material = aoMat;
  strip.isPickable = false;
  strip.parent = parent;
  return strip;
}

export interface AnyParticleSystem {
  start: () => void;
  stop: () => void;
  dispose: () => void;
  emitter: unknown;
}

/** Creates a GPU-accelerated ember/fire particle system when WebGL2 supports it, with CPU fallback */
export function createTorchParticleSystem(
  scene: Scene,
  name: string,
  emitterPos: Vector3,
  particleTex: Texture,
  isTouch: boolean,
): AnyParticleSystem {
  let useGpu = GPUParticleSystem.IsSupported;
  let ps: GPUParticleSystem | ParticleSystem;
  if (useGpu) {
    try {
      ps = new GPUParticleSystem(name, {capacity: isTouch ? 70 : 120}, scene);
    } catch {
      useGpu = false;
      ps = new ParticleSystem(name, isTouch ? 18 : 28, scene);
    }
  } else {
    ps = new ParticleSystem(name, isTouch ? 18 : 28, scene);
  }

  ps.particleTexture = particleTex;
  ps.emitter = emitterPos;
  ps.minEmitBox = new Vector3(-0.22, 0, -0.22);
  ps.maxEmitBox = new Vector3(0.22, 0.08, 0.22);
  ps.color1 = new Color4(1.0, 0.88, 0.36, 0.95);
  ps.color2 = new Color4(1.0, 0.42, 0.1, 0.82);
  ps.colorDead = new Color4(0.35, 0.08, 0.02, 0);
  ps.minSize = 0.2;
  ps.maxSize = 0.46;
  ps.minLifeTime = 0.35;
  ps.maxLifeTime = 0.85;
  ps.emitRate = useGpu ? (isTouch ? 34 : 58) : isTouch ? 14 : 24;
  ps.gravity = new Vector3(0, 2.4, 0);
  ps.direction1 = new Vector3(-0.38, 1.5, -0.38);
  ps.direction2 = new Vector3(0.38, 2.6, 0.38);
  ps.blendMode = ParticleSystem.BLENDMODE_ADD;
  ps.start();
  return ps;
}

/** Reusable GPU/fallback burst emitter for impact dust & arrow sparks */
export function createOneShotDustBurst(
  scene: Scene,
  name: string,
  smokeTex: Texture,
  isTouch: boolean,
): {trigger: (pos: Vector3, count?: number) => void; dispose: () => void} {
  const cap = isTouch ? 24 : 44;
  const ps = new ParticleSystem(name, cap, scene);
  ps.particleTexture = smokeTex;
  ps.emitter = new Vector3(0, -50, 0);
  ps.minEmitBox = new Vector3(-0.28, -0.1, -0.28);
  ps.maxEmitBox = new Vector3(0.28, 0.25, 0.28);
  ps.color1 = new Color4(0.88, 0.82, 0.72, 0.72);
  ps.color2 = new Color4(0.68, 0.62, 0.52, 0.52);
  ps.colorDead = new Color4(0.55, 0.5, 0.44, 0);
  ps.minSize = 0.35;
  ps.maxSize = 0.92;
  ps.minLifeTime = 0.32;
  ps.maxLifeTime = 0.7;
  ps.emitRate = 0;
  ps.gravity = new Vector3(0, -0.6, 0);
  ps.direction1 = new Vector3(-2.6, 1.2, -2.6);
  ps.direction2 = new Vector3(2.6, 3.2, 2.6);
  ps.start();

  return {
    trigger: (pos, count = 8) => {
      ps.emitter = pos.clone();
      ps.manualEmitCount = count;
    },
    dispose: () => ps.dispose(),
  };
}
