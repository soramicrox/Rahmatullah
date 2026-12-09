import * as THREE from 'three';

function makeSoftNebulaTex(c1: string, c2: string) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, c1);
  g.addColorStop(0.45, c2);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRealisticExoplanetMaterial(
  bodyId: string,
  sunDir: THREE.Vector3,
  cloudTex: THREE.Texture,
): THREE.ShaderMaterial {
  const mode = bodyId === 'pyroclast' ? 2.0 : bodyId === 'nyxia-crystal' ? 1.0 : 0.0;
  return new THREE.ShaderMaterial({
    uniforms: {
      uMode: {value: mode},
      uSunDir: {value: sunDir.clone().normalize()},
      uCloudMap: {value: cloudTex},
      uTime: {value: 0},
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vLocalPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uMode;
      uniform vec3 uSunDir;
      uniform sampler2D uCloudMap;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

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
        for (int i = 0; i < 5; i++) {
          v += a * noise3(p);
          p = p * 2.18 + vec3(3.1, 7.4, 5.2);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(uSunDir);

        float ndotl = dot(N, L);
        float dayFactor = smoothstep(-0.1, 0.18, ndotl);
        float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 2.8);

        float nBase = fbm(vLocalPos * 4.2);
        float nDetail = fbm(vLocalPos * 14.0 + nBase * 1.4);
        float elevation = nBase * 0.72 + nDetail * 0.28;
        float cloudVal = texture2D(uCloudMap, vec2(fract(vUv.x + uTime * 0.002), vUv.y)).r;

        vec3 col = vec3(0.0);
        vec3 nightGlow = vec3(0.0);
        vec3 scatterCol = vec3(0.35, 0.68, 1.0);
        float specMask = 0.0;

        if (uMode < 0.5) {
          // ELYSIA PRIME: Intricate fractal continents, turquoise shores, snowy peaks, ocean specular!
          float seaLevel = 0.52;
          float lat = abs(vLocalPos.y);
          vec3 deepSea = vec3(0.03, 0.14, 0.36);
          vec3 shallowSea = vec3(0.08, 0.44, 0.58);
          vec3 forest = vec3(0.16, 0.38, 0.18);
          vec3 highlands = vec3(0.38, 0.42, 0.32);
          vec3 snow = vec3(0.92, 0.96, 1.0);

          if (elevation < seaLevel) {
            float depth = smoothstep(0.28, seaLevel, elevation);
            col = mix(deepSea, shallowSea, depth);
            specMask = 1.0;
          } else {
            float h = smoothstep(seaLevel, 0.85, elevation);
            col = mix(forest, highlands, smoothstep(0.15, 0.65, h));
            col = mix(col, snow, smoothstep(0.62, 0.85, h + lat * 0.45));
          }
          if (lat > 0.84 + nDetail * 0.08) {
            col = snow;
            specMask = 0.1;
          }
          col *= (1.0 - cloudVal * 0.45);
          scatterCol = vec3(0.38, 0.78, 1.0);
        } else if (uMode < 1.5) {
          // NYXIA CRYSTAL: Dark obsidian continents + glowing cyan-violet bioluminescent crystal veins!
          float ridge = 1.0 - abs(noise3(vLocalPos * 12.0 + nBase * 2.0) * 2.0 - 1.0);
          float veins = pow(ridge, 6.0);
          vec3 darkBasalt = vec3(0.07, 0.06, 0.16);
          vec3 violetCrag = vec3(0.22, 0.12, 0.38);
          vec3 crystalSea = vec3(0.05, 0.24, 0.42);
          col = elevation < 0.5 ? crystalSea : mix(darkBasalt, violetCrag, smoothstep(0.5, 0.82, elevation));
          specMask = elevation < 0.5 ? 0.85 : 0.25;
          nightGlow = mix(vec3(0.1, 0.85, 0.95), vec3(0.85, 0.28, 0.95), nDetail) * veins * 1.45;
          col += nightGlow * 0.45;
          scatterCol = vec3(0.65, 0.38, 1.0);
        } else {
          // PYROCLAST IV: Fractured volcanic basalt + blazing glowing molten magma fissures!
          float fissure = 1.0 - abs(noise3(vLocalPos * 10.5 + nBase * 2.2) * 2.0 - 1.0);
          float lavaFlow = smoothstep(0.68, 0.92, fissure) + smoothstep(0.38, 0.22, elevation);
          lavaFlow = clamp(lavaFlow, 0.0, 1.0);
          vec3 obsidian = vec3(0.08, 0.06, 0.06);
          vec3 ashRock = vec3(0.22, 0.14, 0.12);
          vec3 magma = mix(vec3(0.95, 0.22, 0.02), vec3(1.0, 0.85, 0.22), pow(lavaFlow, 1.6));
          col = mix(obsidian, ashRock, nDetail);
          nightGlow = magma * lavaFlow * 1.65;
          col = mix(col, magma, lavaFlow * 0.85);
          scatterCol = vec3(1.0, 0.38, 0.12);
        }

        // Sunlit shading + specular ocean reflection + Rayleigh surface haze
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 42.0) * specMask * dayFactor;
        vec3 lit = col * (0.04 + dayFactor * 1.12) + vec3(0.9, 0.96, 1.0) * spec * 0.85;
        float haze = (0.12 + 0.72 * fresnel) * smoothstep(-0.1, 0.45, ndotl);
        lit = mix(lit, scatterCol, clamp(haze, 0.0, 0.78));

        // Night side emissive glow (lava rivers & bioluminescent crystal veins!)
        float nightMask = smoothstep(0.2, -0.3, ndotl);
        lit += nightGlow * (0.35 + nightMask * 0.95);

        gl_FragColor = vec4(lit, 1.0);
      }
    `,
  });
}

export function createWormholeGateMesh(radius: number, accentHex: string) {
  const group = new THREE.Group();
  const disposables: {dispose: () => void}[] = [];

  const coreGeo = new THREE.SphereGeometry(radius * 0.42, 24, 24);
  const coreMat = new THREE.MeshBasicMaterial({color: '#000000'});
  group.add(new THREE.Mesh(coreGeo, coreMat));
  disposables.push(coreGeo, coreMat);

  const vortexGeo = new THREE.RingGeometry(radius * 0.42, radius * 1.15, 64, 1);
  const vortexMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uColor: {value: new THREE.Color(accentHex)},
    },
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vPos;
      void main() {
        float r = length(vPos);
        float ang = atan(vPos.y, vPos.x);
        float swirl = 0.5 + 0.5 * sin(ang * 6.0 + r * 0.25 - uTime * 5.5);
        float ring = exp(-pow((r - ${ (radius * 0.52).toFixed(1) }) * 0.14, 2.0));
        float fade = smoothstep(${ (radius * 0.42).toFixed(1) }, ${ (radius * 0.52).toFixed(1) }, r) *
                     (1.0 - smoothstep(${ (radius * 0.85).toFixed(1) }, ${ (radius * 1.15).toFixed(1) }, r));
        vec3 col = mix(uColor, vec3(1.0, 0.98, 0.92), swirl * 0.4 + ring * 0.6);
        gl_FragColor = vec4(col * 1.35, clamp((fade * (0.45 + swirl * 0.55) + ring * 0.6), 0.0, 1.0));
      }
    `,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const vortex = new THREE.Mesh(vortexGeo, vortexMat);
  group.add(vortex);
  disposables.push(vortexGeo, vortexMat);

  const outerGeo = new THREE.TorusGeometry(radius * 1.12, 1.6, 12, 48);
  const outerMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    metalness: 0.85,
    roughness: 0.25,
    emissive: accentHex,
    emissiveIntensity: 0.8,
  });
  const outerRing = new THREE.Mesh(outerGeo, outerMat);
  group.add(outerRing);
  disposables.push(outerGeo, outerMat);

  const update = (dt: number, elapsed: number) => {
    vortexMat.uniforms.uTime.value = elapsed;
    outerRing.rotation.z += dt * 0.35;
  };

  return {group, update, disposables};
}

export function buildDeepSpaceNebulaSector(scene: THREE.Scene) {
  const disposables: {dispose: () => void}[] = [];

  const nebCyan = makeSoftNebulaTex('rgba(56,189,248,0.28)', 'rgba(14,116,144,0.08)');
  const nebMagenta = makeSoftNebulaTex('rgba(217,70,239,0.26)', 'rgba(107,33,168,0.08)');
  const nebGold = makeSoftNebulaTex('rgba(251,191,36,0.22)', 'rgba(180,83,9,0.06)');
  disposables.push(nebCyan, nebMagenta, nebGold);

  // 22 Pass-Through Volumetric-Style 3D Nebula Clouds along flight lanes!
  const textures = [nebCyan, nebMagenta, nebGold];
  for (let i = 0; i < 22; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures[i % textures.length],
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    const ang = i * 1.75;
    const dist = 4500 + (i % 6) * 4200;
    sp.position.set(
      Math.cos(ang) * dist,
      ((i % 5) - 2) * 1400,
      Math.sin(ang) * dist,
    );
    const s = 4800 + (i % 4) * 2200;
    sp.scale.set(s, s * 0.72, 1);
    scene.add(sp);
    disposables.push(mat);
  }

  // Binary Companion Golden Star (orbiting near Vega-IX!)
  const compPivot = new THREE.Group();
  scene.add(compPivot);
  const compGeo = new THREE.SphereGeometry(420, 32, 32);
  const compMat = new THREE.MeshBasicMaterial({color: '#FDE047'});
  const compStar = new THREE.Mesh(compGeo, compMat);
  compStar.position.set(3200, 350, -1800);
  compPivot.add(compStar);

  const compGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: nebGold,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.9,
    }),
  );
  compGlow.scale.set(2200, 2200, 1);
  compStar.add(compGlow);
  disposables.push(compGeo, compMat, compGlow.material);

  // Ancient Orbital Halo Megastructure near Elysia Prime (fly right through it!)
  const megaGroup = new THREE.Group();
  megaGroup.position.set(11250, 180, 7950);
  megaGroup.rotation.set(0.35, 0.7, 0.2);
  const megaGeo = new THREE.TorusGeometry(65, 3.2, 12, 64);
  const megaMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    metalness: 0.85,
    roughness: 0.22,
    emissive: '#38BDF8',
    emissiveIntensity: 0.9,
  });
  megaGroup.add(new THREE.Mesh(megaGeo, megaMat));
  scene.add(megaGroup);
  disposables.push(megaGeo, megaMat);

  const update = (dt: number) => {
    compPivot.rotation.y += dt * 0.04;
    megaGroup.rotation.z += dt * 0.08;
  };

  return {update, disposables};
}
