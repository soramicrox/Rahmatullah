import * as THREE from 'three';

export function createSpaceEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#040914');

  const sunBall = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 16, 16),
    new THREE.MeshBasicMaterial({color: '#FFE6B0'}),
  );
  sunBall.position.set(12, 6, -8);
  envScene.add(sunBall);

  const earthBall = new THREE.Mesh(
    new THREE.SphereGeometry(9, 16, 16),
    new THREE.MeshBasicMaterial({color: '#3B82F6'}),
  );
  earthBall.position.set(-14, -5, 4);
  envScene.add(earthBall);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

export function createRealisticEarthMaterial(
  dayTex: THREE.Texture,
  nightTex: THREE.Texture,
  specTex: THREE.Texture,
  cloudTex: THREE.Texture,
  sunDir: THREE.Vector3,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      dayMap: {value: dayTex},
      nightMap: {value: nightTex},
      specMap: {value: specTex},
      cloudMap: {value: cloudTex},
      sunDirection: {value: sunDir.clone().normalize()},
      cloudOffset: {value: 0},
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D dayMap;
      uniform sampler2D nightMap;
      uniform sampler2D specMap;
      uniform sampler2D cloudMap;
      uniform vec3 sunDirection;
      uniform float cloudOffset;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(sunDirection);

        float ndotl = dot(N, L);
        float dayFactor = smoothstep(-0.08, 0.16, ndotl);
        float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 2.8);

        vec3 dayColor = texture2D(dayMap, vUv).rgb;
        vec3 nightColor = texture2D(nightMap, vUv).rgb;
        float oceanMask = texture2D(specMap, vUv).r;
        float cloudVal = texture2D(cloudMap, vec2(fract(vUv.x + cloudOffset), vUv.y)).r;

        dayColor = mix(dayColor, vec3(dot(dayColor, vec3(0.3, 0.59, 0.11))), 0.12);
        dayColor *= (1.0 - cloudVal * 0.42);

        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 46.0) * oceanMask * dayFactor;
        vec3 specularColor = vec3(1.0, 0.93, 0.8) * spec * 0.85;

        float terminator = exp(-pow(ndotl * 15.0, 2.0));
        vec3 twilightTint = vec3(0.9, 0.45, 0.22) * terminator * 0.06;

        vec3 litSurface = dayColor * (0.012 + dayFactor * 1.08) + specularColor + twilightTint;

        vec3 scatterColor = vec3(0.32, 0.64, 1.0);
        float hazeAmount = (0.14 + 0.72 * fresnel) * smoothstep(-0.08, 0.42, ndotl);
        litSurface = mix(litSurface, scatterColor, clamp(hazeAmount, 0.0, 0.78));

        float nightMask = smoothstep(0.02, -0.18, ndotl) * (1.0 - cloudVal * 0.55);
        vec3 cities = nightColor * vec3(1.2, 0.86, 0.5) * nightMask * 1.3;

        vec3 nightRim = vec3(0.12, 0.28, 0.55) * fresnel * 0.28 * (1.0 - dayFactor);

        gl_FragColor = vec4(litSurface + cities + nightRim, 1.0);
      }
    `,
  });
}

export function createRealisticCloudMaterial(
  cloudTex: THREE.Texture,
  sunDir: THREE.Vector3,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      cloudMap: {value: cloudTex},
      sunDirection: {value: sunDir.clone().normalize()},
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D cloudMap;
      uniform vec3 sunDirection;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(vViewDir);
        float ndotl = dot(N, normalize(sunDirection));
        float dayLight = smoothstep(-0.18, 0.3, ndotl);
        float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 2.5);

        vec4 c = texture2D(cloudMap, vUv);
        float alpha = c.a * (0.15 + dayLight * 0.8) * (1.0 - fresnel * 0.35);
        vec3 cloudCol = mix(vec3(0.75, 0.85, 0.98), vec3(1.0, 0.98, 0.95), dayLight);
        cloudCol = mix(cloudCol, vec3(0.45, 0.72, 1.0), fresnel * 0.55);

        gl_FragColor = vec4(cloudCol * (0.015 + dayLight * 0.98), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

export function createAtmosphereMaterial(sunDir: THREE.Vector3): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      sunDirection: {value: sunDir.clone().normalize()},
      dayColor: {value: new THREE.Color('#66BBFF')},
      twilightColor: {value: new THREE.Color('#1E3A8A')},
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorldNormal;
      varying vec3 vViewPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 sunDirection;
      uniform vec3 dayColor;
      uniform vec3 twilightColor;
      varying vec3 vNormal;
      varying vec3 vWorldNormal;
      varying vec3 vViewPosition;
      void main() {
        vec3 viewDir = normalize(vViewPosition);
        float rim = pow(clamp(0.65 - dot(vNormal, viewDir), 0.0, 1.0), 4.6);
        float sunLight = smoothstep(-0.3, 0.5, dot(vWorldNormal, sunDirection));
        vec3 color = mix(twilightColor * 0.25, dayColor, sunLight);
        gl_FragColor = vec4(color, 1.0) * rim * (0.2 + sunLight * 1.15);
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

export function createSunSurfaceMaterial(glareNear = 99999.0, glareFar = 99999.0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uGlareNear: {value: glareNear},
      uGlareFar: {value: glareFar},
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uGlareNear;
      uniform float uGlareFar;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vPos;

      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(
            mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
            mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x),
            f.y
          ),
          mix(
            mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
            mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x),
            f.y
          ),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p = p * 2.15 + vec3(1.7, 9.2, 4.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 q = vPos * 6.5 + vec3(uTime * 0.06, -uTime * 0.04, uTime * 0.05);
        float n1 = fbm(q);
        float n2 = fbm(vPos * 14.0 - vec3(uTime * 0.09) + n1 * 1.4);
        float heat = clamp(n1 * 0.62 + n2 * 0.48, 0.0, 1.0);

        float ndotv = clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
        float limb = pow(ndotv, 0.45);

        vec3 sunspot = vec3(0.55, 0.14, 0.02);
        vec3 deepPlasma = vec3(0.96, 0.36, 0.04);
        vec3 brightGold = vec3(1.0, 0.72, 0.18);
        vec3 incandescent = vec3(1.0, 0.94, 0.68);
        vec3 coreWhite = vec3(1.0, 0.99, 0.92);

        vec3 col = mix(sunspot, deepPlasma, smoothstep(0.18, 0.42, heat));
        col = mix(col, brightGold, smoothstep(0.40, 0.65, heat));
        col = mix(col, incandescent, smoothstep(0.62, 0.85, heat));
        col = mix(col, coreWhite, smoothstep(0.84, 0.98, heat));

        // Realistic stellar limb darkening
        col *= (0.58 + 0.55 * limb);
        col = mix(col, coreWhite, pow(ndotv, 2.8) * 0.42);
        col += vec3(1.0, 0.38, 0.06) * pow(1.0 - ndotv, 3.5) * 0.45;

        // Distance-based LOD Glare: far away = blinding white-gold star; close up = plasma details emerge smoothly!
        float camDist = length(vViewPos);
        float glareFactor = uGlareNear > 50000.0 ? 1.0 : smoothstep(uGlareNear, uGlareFar, camDist);
        vec3 distantStarCol = mix(vec3(1.0, 0.72, 0.22), vec3(1.0, 0.99, 0.92), pow(ndotv, 0.45));
        col = mix(col * 1.15, distantStarCol * 1.55, glareFactor);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createSolarCoronaRimMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}},
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        // BackSide normals point outward, so dot(N, V) is 0 at outer edge and negative inward!
        float d = max(0.0, -dot(normalize(vNormal), normalize(vViewPos)));
        float glow = pow(clamp(d / 0.68, 0.0, 1.0), 3.2);
        float shimmer = 0.92 + 0.08 * sin(uTime * 2.2);
        vec3 col = mix(vec3(1.0, 0.35, 0.05), vec3(1.0, 0.82, 0.38), glow);
        gl_FragColor = vec4(col, 1.0) * glow * 1.05 * shimmer;
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

export function createSolarProminenceMaterial(seed = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uSeed: {value: seed},
    },
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSeed;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float surge = sin(uTime * 1.2 + uSeed) * 0.12;
        pos *= (1.0 + max(0.0, surge) * sin(uv.x * 3.14159));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSeed;
      void main() {
        float erupt = 0.45 + 0.55 * sin(uTime * 0.9 + uSeed * 2.1);
        float arcFade = sin(vUv.x * 3.14159);
        float flow = 0.6 + 0.4 * sin(vUv.x * 12.0 - uTime * 2.8 + uSeed);
        vec3 col = mix(vec3(1.0, 0.25, 0.02), vec3(1.0, 0.8, 0.28), arcFade * flow);
        float alpha = pow(arcFade, 1.8) * erupt * flow * 0.65;
        gl_FragColor = vec4(col * 1.25, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function createSunCoronaTextures() {
  const coronaCanvas = document.createElement('canvas');
  coronaCanvas.width = 256;
  coronaCanvas.height = 256;
  const ctx = coronaCanvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255, 255, 245, 1)');
  grad.addColorStop(0.12, 'rgba(255, 234, 175, 0.9)');
  grad.addColorStop(0.32, 'rgba(255, 174, 70, 0.42)');
  grad.addColorStop(0.65, 'rgba(255, 120, 35, 0.1)');
  grad.addColorStop(1, 'rgba(255, 100, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const coronaTex = new THREE.CanvasTexture(coronaCanvas);
  coronaTex.colorSpace = THREE.SRGBColorSpace;

  const flareCanvas = document.createElement('canvas');
  flareCanvas.width = 512;
  flareCanvas.height = 64;
  const fCtx = flareCanvas.getContext('2d')!;
  const hGrad = fCtx.createLinearGradient(0, 32, 512, 32);
  hGrad.addColorStop(0, 'rgba(130, 195, 255, 0)');
  hGrad.addColorStop(0.32, 'rgba(170, 215, 255, 0.15)');
  hGrad.addColorStop(0.5, 'rgba(255, 242, 205, 0.5)');
  hGrad.addColorStop(0.68, 'rgba(170, 215, 255, 0.15)');
  hGrad.addColorStop(1, 'rgba(130, 195, 255, 0)');
  fCtx.fillStyle = hGrad;
  fCtx.fillRect(0, 28, 512, 8);

  const vMask = fCtx.createRadialGradient(256, 32, 2, 256, 32, 256);
  vMask.addColorStop(0, 'rgba(255,255,255,1)');
  vMask.addColorStop(1, 'rgba(255,255,255,0)');
  fCtx.globalCompositeOperation = 'destination-in';
  fCtx.fillStyle = vMask;
  fCtx.fillRect(0, 0, 512, 64);

  const flareTex = new THREE.CanvasTexture(flareCanvas);
  flareTex.colorSpace = THREE.SRGBColorSpace;

  return {coronaTex, flareTex};
}

function createHullPanelTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EEF4FA';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle aerospace white-silver armor plating panels
  ctx.fillStyle = '#DCE6F2';
  ctx.fillRect(24, 24, 190, 110);
  ctx.fillRect(256, 180, 210, 140);
  ctx.fillRect(48, 345, 175, 130);

  ctx.fillStyle = '#F8FBFF';
  ctx.fillRect(240, 28, 210, 105);
  ctx.fillRect(30, 170, 195, 135);

  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  for (let i = 48; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  for (let j = 64; j < 512; j += 128) {
    ctx.beginPath();
    ctx.moveTo(j, 0);
    ctx.lineTo(j, 512);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGlowTexture(inner: string, mid: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.26, mid);
  grad.addColorStop(0.58, outer);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Volumetric Plasma Shader pointing backward along -Z (vUv.y = 0 at nozzle base, 1 at tip)
function createPlasmaPlumeMaterial(seedOffset = 0, isRed = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uSeed: {value: seedOffset},
      uCore: {value: new THREE.Color(isRed ? '#FFF1F2' : '#E0F7FF')},
      uMid: {value: new THREE.Color(isRed ? '#FB7185' : '#22D3EE')},
      uTail: {value: new THREE.Color(isRed ? '#E11D48' : '#7C3AED')},
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform float uSeed;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec3 pos = position;
        float flicker = 1.0 + sin(uTime * 22.0 + pos.z * 8.0 + uSeed) * 0.08;
        pos.xy *= flicker;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform float uSeed;
      uniform vec3 uCore;
      uniform vec3 uMid;
      uniform vec3 uTail;
      void main() {
        float along = clamp(1.0 - vUv.y, 0.0, 1.0);
        float edgeFade = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.3);
        float pulse = 0.8 + 0.2 * sin(uTime * 18.0 + along * 14.0 + uSeed);

        vec3 col = mix(uTail, uMid, smoothstep(0.08, 0.55, along));
        col = mix(col, uCore, smoothstep(0.65, 0.98, along));

        float alpha = pow(along, 1.4) * edgeFade * pulse * 1.15;
        gl_FragColor = vec4(col * 1.45, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// White/Cyan/Red Sentinel Interceptor matching user's exact reference (+Z forward)
export function createNoMansSkyFighter() {
  const shipRoot = new THREE.Group();
  const hullGroup = new THREE.Group();
  shipRoot.add(hullGroup);

  const panelTex = createHullPanelTexture();
  const cyanGlowTex = createGlowTexture(
    'rgba(235, 252, 255, 1)',
    'rgba(34, 211, 238, 0.88)',
    'rgba(99, 102, 241, 0.35)',
  );
  const redGlowTex = createGlowTexture(
    'rgba(255, 240, 242, 1)',
    'rgba(251, 113, 133, 0.9)',
    'rgba(225, 29, 72, 0.35)',
  );

  const whiteArmorMat = new THREE.MeshStandardMaterial({
    map: panelTex,
    bumpMap: panelTex,
    bumpScale: 0.016,
    color: '#F1F6FC',
    metalness: 0.45,
    roughness: 0.32,
    envMapIntensity: 1.35,
  });
  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: '#161E2E',
    metalness: 0.82,
    roughness: 0.34,
    envMapIntensity: 1.2,
  });
  const slateTrimMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    metalness: 0.72,
    roughness: 0.3,
  });
  const cyanJetMat = new THREE.MeshBasicMaterial({color: '#22D3EE'});
  const redJetMat = new THREE.MeshBasicMaterial({color: '#FF3B6B'});
  const redWireMat = new THREE.MeshStandardMaterial({color: '#EF4444', roughness: 0.45});

  const plasmaMaterials: THREE.ShaderMaterial[] = [];
  const glowSprites: THREE.Sprite[] = [];

  // Helper: adds plasma cone + glow halo + optional beam trailing strictly BACKWARD (-Z)
  const addThrusterVfx = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    radius: number,
    length: number,
    seed: number,
    isRed = false,
    hasBeam = false,
  ) => {
    const plasmaMat = createPlasmaPlumeMaterial(seed, isRed);
    plasmaMaterials.push(plasmaMat);

    // Rotate cone so base sits at z=0 and tip extends backward to z=-length
    const plumeGeo = new THREE.ConeGeometry(radius, length, 18, 6, true);
    plumeGeo.rotateX(-Math.PI / 2);
    plumeGeo.translate(0, 0, -length / 2);
    const plume = new THREE.Mesh(plumeGeo, plasmaMat);
    plume.position.set(x, y, z);
    parent.add(plume);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: isRed ? redGlowTex : cyanGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.95,
      }),
    );
    halo.scale.set(radius * 5.8, radius * 5.8, 1);
    halo.position.set(x, y, z - 0.05);
    parent.add(halo);
    glowSprites.push(halo);

    if (hasBeam) {
      const beamLen = length * 4.2;
      const beamGeo = new THREE.CylinderGeometry(0.005, radius * 0.28, beamLen, 8, 1, true);
      beamGeo.rotateX(-Math.PI / 2);
      beamGeo.translate(0, 0, -beamLen / 2);
      const beamMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(x, y, z);
      parent.add(beam);
    }
  };

  // 1. Broad Muscular White Central Fuselage (-1.35 tail to +1.65 broad Sentinel nose)
  const coreShape = new THREE.Shape();
  coreShape.moveTo(-1.35, -0.22);
  coreShape.lineTo(-1.42, 0.25);
  coreShape.lineTo(-0.4, 0.36);
  coreShape.lineTo(0.85, 0.22);
  coreShape.lineTo(1.62, -0.04);
  coreShape.lineTo(1.55, -0.18);
  coreShape.lineTo(0.4, -0.26);
  coreShape.closePath();

  const coreGeo = new THREE.ExtrudeGeometry(coreShape, {
    depth: 0.88,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  coreGeo.translate(0, 0, -0.44);
  coreGeo.rotateY(-Math.PI / 2);
  hullGroup.add(new THREE.Mesh(coreGeo, whiteArmorMat));

  // Stepped white rear tail engine block (signature box tail of Sentinel Ref #2)
  const tailBlock = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.65), whiteArmorMat);
  tailBlock.position.set(0, 0.06, -1.25);
  hullGroup.add(tailBlock);

  const tailRibs = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.85), darkFrameMat);
  tailRibs.position.set(0, 0.38, -0.45);
  hullGroup.add(tailRibs);

  // Broad black Sentinel forward visor brow + 4 sharp weapon/sensor lances (+Z)
  const visorShield = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.68), darkFrameMat);
  visorShield.position.set(0, 0.1, 1.15);
  visorShield.rotation.x = 0.24;
  hullGroup.add(visorShield);

  // Glowing cyan sensor slit inside Sentinel visor
  const eyeSlit = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.05), cyanJetMat);
  eyeSlit.position.set(0, 0.08, 1.5);
  hullGroup.add(eyeSlit);

  // 4 Forward Lances / Cannons (Ref #1 side view)
  [
    {x: -0.68, y: 0.02, len: 1.05},
    {x: 0.68, y: 0.02, len: 1.05},
    {x: -0.38, y: -0.16, len: 0.85},
    {x: 0.38, y: -0.16, len: 0.85},
  ].forEach(({x, y, len}) => {
    const lance = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.036, len, 8),
      darkFrameMat,
    );
    lance.rotation.x = Math.PI / 2;
    lance.position.set(x, y, 1.25 + len * 0.35);
    hullGroup.add(lance);
  });

  // 2. Central Rectangular Cyan Main Thruster + Long Backward Ion Beam!
  const centerNozzle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.25), darkFrameMat);
  centerNozzle.position.set(0, -0.02, -1.58);
  hullGroup.add(centerNozzle);

  const centerCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.06), cyanJetMat);
  centerCore.position.set(0, -0.02, -1.7);
  hullGroup.add(centerCore);

  addThrusterVfx(hullGroup, 0, -0.02, -1.7, 0.2, 1.35, 0.4, false, true);

  // 3. Symmetrical Left & Right Wings, Twin Red Shoulder Pods, Lower Cyan Box Thrusters & Ventral Fins
  const lowerWingShape = new THREE.Shape();
  lowerWingShape.moveTo(0.45, 0.52);
  lowerWingShape.lineTo(1.95, 0.02);
  lowerWingShape.lineTo(1.65, -0.82);
  lowerWingShape.lineTo(0.45, -0.95);
  lowerWingShape.closePath();

  const lowerWingGeo = new THREE.ExtrudeGeometry(lowerWingShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.02,
  });
  lowerWingGeo.rotateX(Math.PI / 2);

  // Upper Dragonfly Folding Gull-Wing Blade
  const upperWingShape = new THREE.Shape();
  upperWingShape.moveTo(0.0, 0.35);
  upperWingShape.lineTo(2.05, -0.25);
  upperWingShape.lineTo(2.25, -0.58);
  upperWingShape.lineTo(0.15, -0.45);
  upperWingShape.closePath();

  const upperWingGeo = new THREE.ExtrudeGeometry(upperWingShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.018,
  });
  upperWingGeo.rotateX(Math.PI / 2);

  [-1, 1].forEach((dir) => {
    const side = new THREE.Group();
    hullGroup.add(side);

    // A) Broad White Lower Delta Wing
    const lowerWing = new THREE.Mesh(lowerWingGeo, whiteArmorMat);
    lowerWing.scale.x = dir;
    lowerWing.position.set(0, -0.1, 0);
    lowerWing.rotation.z = dir * -0.04;
    side.add(lowerWing);

    // Outer Wingtip Slender Spike
    const tipSpike = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.045, 0.14), whiteArmorMat);
    tipSpike.position.set(dir * 2.05, -0.14, -0.18);
    tipSpike.rotation.y = dir * 0.22;
    side.add(tipSpike);

    // B) Lower Outrigger Cyan Rectangular Thruster Pod (Ref #2!)
    const lowerPod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 1.05), darkFrameMat);
    lowerPod.position.set(dir * 1.48, -0.26, -0.45);
    lowerPod.rotation.z = dir * 0.12;
    side.add(lowerPod);

    const lowerCyanCore = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.05), cyanJetMat);
    lowerCyanCore.position.set(dir * 1.48, -0.26, -0.98);
    lowerCyanCore.rotation.z = dir * 0.12;
    side.add(lowerCyanCore);

    addThrusterVfx(side, dir * 1.48, -0.26, -0.98, 0.16, 0.95, dir * 1.3, false, false);

    // C) Slanted Rear Inner Cyan Boost Vents flanking tail
    const innerVent = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.06), cyanJetMat);
    innerVent.position.set(dir * 0.62, -0.08, -1.32);
    innerVent.rotation.z = dir * -0.25;
    side.add(innerVent);
    addThrusterVfx(side, dir * 0.62, -0.08, -1.34, 0.11, 0.65, dir * 3.1, false, false);

    // D) Vertical White Ventral Stabilizer Fin hanging under tail (Ref #2!)
    const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.68, 0.56), whiteArmorMat);
    vFin.position.set(dir * 0.42, -0.52, -0.95);
    vFin.rotation.z = dir * -0.14;
    side.add(vFin);

    // E) Shoulder Joint + White Twin-Barrel Upper Engine Pod + 4 Glowing RED Nozzles!
    const shoulderDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.36, 14),
      darkFrameMat,
    );
    shoulderDrum.position.set(dir * 0.72, 0.24, -0.35);
    side.add(shoulderDrum);

    const redPodBlock = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 1.05), whiteArmorMat);
    redPodBlock.position.set(dir * 0.64, 0.46, -0.58);
    redPodBlock.rotation.z = dir * -0.14;
    side.add(redPodBlock);

    // 4 Glowing RED Engine Ports per shoulder pod (2x2 cluster like Ref #2!)
    [
      {ox: -0.1, oy: 0.08},
      {ox: 0.1, oy: 0.08},
      {ox: -0.1, oy: -0.08},
      {ox: 0.1, oy: -0.08},
    ].forEach(({ox, oy}, idx) => {
      const px = dir * 0.64 + ox;
      const py = 0.46 + oy;
      const pz = -1.12;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.1, 12), slateTrimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(px, py, pz + 0.02);
      side.add(rim);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), redJetMat);
      core.rotation.x = Math.PI / 2;
      core.position.set(px, py, pz - 0.02);
      side.add(core);

      addThrusterVfx(side, px, py, pz - 0.03, 0.075, 0.68, idx + dir * 2.5, true, false);
    });

    // F) Upper Drooped Dragonfly Gull-Wing + Radiator Teeth + Red Hydraulic Cable!
    const upperWing = new THREE.Mesh(upperWingGeo, whiteArmorMat);
    upperWing.scale.x = dir;
    upperWing.position.set(dir * 0.62, 0.38, -0.15);
    upperWing.rotation.z = dir * -0.44; // Dramatic gull-wing droop like Ref #1 & #2!
    side.add(upperWing);

    // Dark mechanical under-wing rib frame + red cable loop
    const underStrut = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.18), darkFrameMat);
    underStrut.position.set(dir * 1.42, 0.0, -0.35);
    underStrut.rotation.z = dir * -0.44;
    side.add(underStrut);

    const redCable = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.015, 6, 12, Math.PI),
      redWireMat,
    );
    redCable.position.set(dir * 2.1, -0.32, -0.45);
    redCable.rotation.z = Math.PI;
    side.add(redCable);

    // Mechanical serrated teeth along wing hinge (Ref #1 signature detail!)
    for (let t = 0; t < 5; t++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.16), darkFrameMat);
      tooth.position.set(dir * (0.75 + t * 0.18), 0.1 - t * 0.04, -0.25 - t * 0.06);
      side.add(tooth);
    }
  });

  // 4. Astronaut inside Translucent Cockpit Canopy behind Sentinel Brow
  const suitMat = new THREE.MeshStandardMaterial({color: '#F8FAFC', roughness: 0.4});
  const visorMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    metalness: 0.95,
    roughness: 0.08,
  });

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), suitMat);
  helmet.position.set(0, 0.42, 0.42);
  hullGroup.add(helmet);

  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), visorMat);
  visor.position.set(0, 0.42, 0.47);
  hullGroup.add(visor);

  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: '#93C5FD',
    transparent: true,
    opacity: 0.3,
    roughness: 0.05,
    metalness: 0.25,
    envMapIntensity: 1.8,
    depthWrite: false,
  });
  const canopyGeo = new THREE.SphereGeometry(0.28, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  canopyGeo.scale(1.05, 0.85, 1.85);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.28, 0.44);
  hullGroup.add(canopy);

  // 5. Navigation Strobe Lights
  const beaconMat = new THREE.MeshBasicMaterial({color: '#FFB020'});
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), beaconMat);
  beacon.position.set(0, 0.46, -0.88);
  hullGroup.add(beacon);

  const wingStrobeMat = new THREE.MeshBasicMaterial({color: '#38BDF8'});
  [-1, 1].forEach((dir) => {
    const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), wingStrobeMat);
    strobe.position.set(dir * 2.55, -0.52, -0.62);
    hullGroup.add(strobe);
  });

  const updateShipVfx = (elapsed: number) => {
    for (const mat of plasmaMaterials) {
      mat.uniforms.uTime.value = elapsed;
    }
    const pulse = 0.86 + Math.sin(elapsed * 15.0) * 0.14;
    for (const sprite of glowSprites) {
      sprite.material.opacity = 0.85 * pulse;
    }
  };

  return {
    shipRoot,
    hullGroup,
    beaconMat,
    wingStrobeMat,
    thrusterGlowMat: cyanJetMat,
    panelTex,
    engineGlowTex: cyanGlowTex,
    redGlowTex,
    updateShipVfx,
  };
}
