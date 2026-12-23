import * as THREE from 'three';

/**
 * Shared GLSL analytical height & dirt path functions matching surfaceTerrainBuilder.ts
 * so GPU-wrapped grass, shoreline foam, and underwater caustics align perfectly with zero CPU cost!
 */
const GLSL_TERRAIN_HELPERS = `
  float surfSmoothstep(float e0, float e1, float x) {
    float t = clamp((x - e0) / max(0.0001, e1 - e0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  float surfTerrainHeight(vec2 xz, float hillH, float craterS) {
    float distOrigin = length(xz);
    float padFlatten = surfSmoothstep(28.0, 72.0, distOrigin);
    float mountainBoost = 1.0 + surfSmoothstep(120.0, 320.0, distOrigin) * 0.85;
    float h1 =
      sin(xz.x * 0.018) * cos(xz.y * 0.018) * hillH * mountainBoost +
      sin(xz.x * 0.048 + 1.3) * sin(xz.y * 0.042 + 0.7) * (hillH * 0.32);

    float craters = 0.0;
    if (craterS > 0.001) {
      float c1 = max(0.0, 1.0 - length(xz - vec2(75.0, -65.0)) / 40.0);
      float c2 = max(0.0, 1.0 - length(xz - vec2(-95.0, 80.0)) / 52.0);
      float c3 = max(0.0, 1.0 - length(xz - vec2(130.0, 110.0)) / 34.0);
      craters -= (sin(c1 * 3.14159265) + sin(c2 * 3.14159265) + sin(c3 * 3.14159265)) * craterS;
    }
    return (h1 + craters) * padFlatten;
  }

  float surfDirtPathMask(vec2 xz) {
    float curveX = (xz.y + 24.0) * -0.55 + sin(xz.y * 0.065) * 8.5;
    float d1 = abs(xz.x - curveX);
    float inRange1 = (xz.y > -56.0 && xz.y < 34.0) ? 1.0 : 0.0;
    float path1 = inRange1 * (1.0 - surfSmoothstep(2.2, 4.4, d1));

    float d2 = abs(xz.y + 18.0 - sin(xz.x * 0.07) * 5.0);
    float inRange2 = (xz.x > -34.0 && xz.x < 54.0) ? 1.0 : 0.0;
    float path2 = inRange2 * (1.0 - surfSmoothstep(2.0, 4.0, d2));
    return max(path1, path2);
  }

  float surfHash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float surfNoise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(surfHash2(i), surfHash2(i + vec2(1.0, 0.0)), f.x),
      mix(surfHash2(i + vec2(0.0, 1.0)), surfHash2(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float surfCloudShadow(vec2 worldXZ, float uTime) {
    vec2 uv = worldXZ * 0.0085 + vec2(uTime * 0.022, uTime * 0.011);
    float n = surfNoise2(uv) * 0.65 + surfNoise2(uv * 2.1 + vec2(4.2, 1.9)) * 0.35;
    return mix(1.0, 0.72, smoothstep(0.46, 0.74, n));
  }
`;

export function createSurfaceSkyMaterial(
  zenithHex: string,
  horizonHex: string,
  sunDir: THREE.Vector3,
  hasClouds: boolean,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uZenith: {value: new THREE.Color(zenithHex)},
      uHorizon: {value: new THREE.Color(horizonHex)},
      uSunDir: {value: sunDir.clone().normalize()},
      uHasClouds: {value: hasClouds ? 1.0 : 0.0},
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform float uHasClouds;
      varying vec3 vWorldDir;

      ${GLSL_TERRAIN_HELPERS}

      float cloudFbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * surfNoise2(p);
          p = p * 2.08 + vec2(3.1, 1.7);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0001, 1.0);

        // Rayleigh sky gradient + Mie golden horizon glow toward sun
        vec3 sky = mix(uHorizon, uZenith, pow(h, 0.52));
        float sunDot = max(0.0001, dot(dir, normalize(uSunDir)));
        float horizonBand = exp(-h * 6.5);
        vec3 mieTint = vec3(1.0, 0.86, 0.62);
        sky = mix(sky, mix(uHorizon, mieTint, 0.45), horizonBand * pow(sunDot, 2.0) * 0.58);

        // Crisp sun disc + soft layered corona halo
        sky += vec3(1.0, 0.84, 0.54) * pow(sunDot, 8.0) * 0.36;
        sky += vec3(1.0, 0.94, 0.78) * pow(sunDot, 64.0) * 0.58;
        sky += vec3(1.0, 0.98, 0.88) * smoothstep(0.9968, 0.9992, sunDot) * 1.25;

        // Soft drifting painterly cumulus clouds with silver linings & bottom shading
        if (uHasClouds > 0.5 && dir.y > 0.03) {
          vec2 uv = dir.xz / (dir.y + 0.16) * 1.12 + vec2(uTime * 0.015, uTime * 0.008);
          float c = cloudFbm(uv);
          float cLit = cloudFbm(uv + normalize(uSunDir.xz) * 0.12);
          float cloudMask = smoothstep(0.44, 0.72, c) * smoothstep(0.03, 0.22, dir.y);
          float shade = clamp(0.65 + (c - cLit) * 2.4, 0.42, 1.0);
          float silverLining = pow(sunDot, 6.0) * (1.0 - smoothstep(0.55, 0.8, c)) * 0.45;
          vec3 cloudShadowCol = mix(uHorizon * 0.85, vec3(0.68, 0.78, 0.92), 0.5);
          vec3 cloudBrightCol = mix(vec3(0.96, 0.98, 1.0), vec3(1.0, 0.94, 0.82), pow(sunDot, 3.0) * 0.5);
          vec3 cloudCol = mix(cloudShadowCol, cloudBrightCol, shade) + vec3(1.0, 0.95, 0.82) * silverLining;
          sky = mix(sky, cloudCol, cloudMask * 0.92);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
}

export function createSurfaceWaterMaterial(
  waterHex: string,
  skyZenithHex: string,
  fogHex: string,
  fogDensity: number,
  sunDir: THREE.Vector3,
  flowMap: THREE.Texture,
  hillHeight: number,
  craterStrength: number,
  waterLevel: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uFlowMap: {value: flowMap},
      uDeepColor: {value: new THREE.Color(waterHex).multiplyScalar(0.48)},
      uShallowColor: {value: new THREE.Color('#4CD8F7')},
      uSkyZenith: {value: new THREE.Color(skyZenithHex)},
      uSkyHorizon: {value: new THREE.Color(fogHex)},
      uSunDir: {value: sunDir.clone().normalize()},
      uFogColor: {value: new THREE.Color(fogHex)},
      uFogDensity: {value: fogDensity},
      uHillHeight: {value: hillHeight},
      uCraterStrength: {value: craterStrength},
      uWaterLevel: {value: waterLevel},
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uFlowMap;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uHillHeight;
      uniform float uCraterStrength;
      uniform float uWaterLevel;
      varying vec3 vWorldPos;

      ${GLSL_TERRAIN_HELPERS}

      vec2 waveSample(vec2 p, float t) {
        float w1 = sin(p.x * 0.42 + t * 1.8) * cos(p.y * 0.36 - t * 1.35);
        float w2 = sin((p.x + p.y) * 0.85 - t * 2.4);
        float w3 = cos((p.x * 0.6 - p.y * 0.9) * 1.35 + t * 2.9);
        return vec2(w1 + w2 * 0.65 + w3 * 0.35, w1 - w2 * 0.55 + w3 * 0.45);
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float bedY = surfTerrainHeight(p, uHillHeight, uCraterStrength);
        float waterDepth = max(0.0, uWaterLevel - bedY);

        // Dual-phase Flow Map distortion (prevents ugly texture stretching!)
        vec2 flowUv = p * 0.015;
        vec2 flow = (texture2D(uFlowMap, flowUv).rg * 2.0 - 1.0) * 1.8;
        float cycle = uTime * 0.24;
        float p0 = fract(cycle);
        float p1 = fract(cycle + 0.5);
        float flowMix = abs((0.5 - p0) / 0.5);

        vec2 r0 = waveSample(p + flow * p0 * 2.2, uTime);
        vec2 r1 = waveSample(p + flow * p1 * 2.2 + vec2(3.7, -2.1), uTime + 1.5);
        vec2 ripple = mix(r0, r1, flowMix);

        vec3 normal = normalize(vec3(ripple.x * 0.085, 1.0, ripple.y * 0.085));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(max(0.0001, 1.0 - max(0.0, dot(normal, viewDir))), 3.2);

        // Reflected sky gradient (cheap planetary mirror alternative!)
        vec3 reflDir = reflect(-viewDir, normal);
        vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, pow(max(0.0001, clamp(reflDir.y, 0.0, 1.0)), 0.55));

        // Shallow turquoise absorption + animated caustics shimmer
        float shallowMask = 1.0 - smoothstep(0.0, 5.2, waterDepth);
        float caustic = pow(max(0.0001, sin(p.x * 1.15 + uTime * 1.6 + flow.x * 2.0) * cos(p.y * 1.25 - uTime * 1.3 + flow.y * 2.0)), 3.0);
        vec3 waterBody = mix(uDeepColor, uShallowColor, shallowMask * 0.78 + 0.14);
        waterBody += vec3(0.45, 0.88, 1.0) * caustic * shallowMask * 0.28;

        vec3 col = mix(waterBody, skyRefl, clamp(0.14 + fresnel * 0.72, 0.0, 0.88));

        // Sparkling sun reflections across flowing ripples
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(0.0001, dot(normal, halfVec)), 110.0);
        float broadSpec = pow(max(0.0001, dot(normal, halfVec)), 18.0);
        col += vec3(1.0, 0.96, 0.84) * (spec * 1.4 + broadSpec * 0.12);

        // Crisp animated shoreline foam rings!
        float foamNoise = surfNoise2(p * 0.65 + flow * 0.8 + vec2(uTime * 0.4, -uTime * 0.25));
        float waveEdge = sin(waterDepth * 7.5 - uTime * 3.1 + foamNoise * 3.5) * 0.5 + 0.5;
        float foamLine = (1.0 - smoothstep(0.05, 0.72, waterDepth)) * (0.45 + 0.55 * foamNoise);
        float lapRing = (1.0 - smoothstep(0.25, 1.55, waterDepth)) * smoothstep(0.68, 0.96, waveEdge) * 0.48;
        float foam = clamp(foamLine * 0.85 + lapRing, 0.0, 1.0);
        col = mix(col, vec3(0.95, 0.98, 1.0), foam * 0.85);

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        float alpha = clamp(0.45 + (1.0 - shallowMask) * 0.44 + foam * 0.35 + fresnel * 0.15, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  });
}

/**
 * Dual-phase Flow Map molten magma shader for Pyroclast (replaces flat orange plane!).
 */
export function createLavaFlowMaterial(
  flowMap: THREE.Texture,
  fogHex: string,
  fogDensity: number,
  hillHeight: number,
  craterStrength: number,
  lavaLevel: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uFlowMap: {value: flowMap},
      uFogColor: {value: new THREE.Color(fogHex)},
      uFogDensity: {value: fogDensity},
      uHillHeight: {value: hillHeight},
      uCraterStrength: {value: craterStrength},
      uLavaLevel: {value: lavaLevel},
    },
    vertexShader: `
      varying vec3 vWorldPos;
      uniform float uTime;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += sin(wp.x * 0.16 + uTime * 1.1) * cos(wp.z * 0.14 - uTime * 0.9) * 0.12;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uFlowMap;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uHillHeight;
      uniform float uCraterStrength;
      uniform float uLavaLevel;
      varying vec3 vWorldPos;

      ${GLSL_TERRAIN_HELPERS}

      float lavaPattern(vec2 p, float t) {
        float a = surfNoise2(p * 0.18 + vec2(t * 0.18, -t * 0.09));
        float b = surfNoise2(p * 0.42 - vec2(t * 0.12, t * 0.16) + a * 1.3);
        float c = surfNoise2(p * 0.92 + b * 1.6);
        return a * 0.45 + b * 0.35 + c * 0.2;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        vec2 flow = (texture2D(uFlowMap, p * 0.012).rg * 2.0 - 1.0) * 6.0;
        float cyc = uTime * 0.11;
        float p0 = fract(cyc);
        float p1 = fract(cyc + 0.5);
        float blend = abs((0.5 - p0) / 0.5);

        float l0 = lavaPattern(p + flow * p0, uTime);
        float l1 = lavaPattern(p + flow * p1 + vec2(5.1, -3.4), uTime + 1.2);
        float heat = mix(l0, l1, blend);

        // Hotter glowing magma rim right along rocky shorelines!
        float bedY = surfTerrainHeight(p, uHillHeight, uCraterStrength);
        float depth = max(0.0, uLavaLevel - bedY);
        float shoreHeat = (1.0 - smoothstep(0.0, 2.2, depth)) * 0.32;
        float pulse = 0.92 + 0.08 * sin(uTime * 2.8 + heat * 9.0);
        float h = clamp((heat + shoreHeat) * pulse, 0.0, 1.0);

        vec3 crust = vec3(0.08, 0.04, 0.03);
        vec3 deepRed = vec3(0.75, 0.12, 0.02);
        vec3 moltenOrange = vec3(1.0, 0.44, 0.04);
        vec3 whiteHot = vec3(1.55, 1.22, 0.52);

        vec3 col = mix(crust, deepRed, smoothstep(0.32, 0.46, h));
        col = mix(col, moltenOrange, smoothstep(0.46, 0.66, h));
        col = mix(col, whiteHot, smoothstep(0.68, 0.88, h));

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

/**
 * Upgrades terrain MeshStandardMaterial via onBeforeCompile so Three.js shadows,
 * IBL, ACES tone mapping, and fog keep working while adding:
 * - Slope-based cliff rock splatting (no UV stretching on steep hills!)
 * - Animated cloud shadows moving across meadows & dunes
 * - Shallow underwater caustics shimmer
 * - Procedural valley/crevice fake AO
 * - Subtle sunlit aerial perspective
 */
export function patchTerrainStandardMaterial(
  mat: THREE.MeshStandardMaterial,
  opts: {
    rockColorHex: string;
    fogHex: string;
    hasClouds: boolean;
    waterLevel?: number;
    isLava?: boolean;
  },
) {
  const uniforms = {
    uSurfTime: {value: 0},
    uCliffColor: {value: new THREE.Color(opts.rockColorHex)},
    uHorizonTint: {value: new THREE.Color(opts.fogHex)},
    uHasClouds: {value: opts.hasClouds ? 1.0 : 0.0},
    uWaterLevel: {value: opts.waterLevel ?? -9999.0},
    uIsLava: {value: opts.isLava ? 1.0 : 0.0},
  };

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vSurfWorldPos;
        varying vec3 vSurfWorldNorm;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vSurfWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vSurfWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uSurfTime;
        uniform vec3 uCliffColor;
        uniform vec3 uHorizonTint;
        uniform float uHasClouds;
        uniform float uWaterLevel;
        uniform float uIsLava;
        varying vec3 vSurfWorldPos;
        varying vec3 vSurfWorldNorm;
        ${GLSL_TERRAIN_HELPERS}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // 1. Slope-based cliff rock splatting (eliminates stretched grass on steep slopes)
        float slope = 1.0 - clamp(vSurfWorldNorm.y, 0.0, 1.0);
        float cliffMask = smoothstep(0.18, 0.44, slope);
        float strata = 0.84 + 0.16 * sin(vSurfWorldPos.y * 2.2 + surfNoise2(vSurfWorldPos.xz * 0.12) * 3.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uCliffColor * strata, cliffMask * 0.88);

        // 2. Micro-variation patches so wide plains never look repetitive
        float macro = surfNoise2(vSurfWorldPos.xz * 0.032);
        diffuseColor.rgb *= (0.9 + macro * 0.22);

        // 3. Cheap procedural valley / crevice AO (fake GTAO)
        float ao = clamp(0.76 + smoothstep(-8.0, 10.0, vSurfWorldPos.y) * 0.24, 0.68, 1.0);
        ao *= mix(1.0, 0.82, cliffMask * 0.55);
        diffuseColor.rgb *= ao;

        // 4. Wet shoreline darkening & underwater caustics (or lava underglow!)
        if (uWaterLevel > -1000.0) {
          if (uIsLava > 0.5) {
            float hotRim = 1.0 - smoothstep(0.0, 4.2, abs(vSurfWorldPos.y - uWaterLevel));
            diffuseColor.rgb += vec3(0.55, 0.18, 0.02) * hotRim * (0.7 + 0.3 * sin(uSurfTime * 3.0 + vSurfWorldPos.x * 0.4));
          } else {
            float wetMask = 1.0 - smoothstep(uWaterLevel - 0.1, uWaterLevel + 1.4, vSurfWorldPos.y);
            diffuseColor.rgb *= mix(1.0, 0.68, wetMask * 0.72);
            if (vSurfWorldPos.y < uWaterLevel) {
              float dSub = uWaterLevel - vSurfWorldPos.y;
              float c = pow(max(0.0001, sin(vSurfWorldPos.x * 1.2 + uSurfTime * 1.8) * cos(vSurfWorldPos.z * 1.3 - uSurfTime * 1.5)), 3.0);
              diffuseColor.rgb += vec3(0.32, 0.78, 0.96) * c * (1.0 - smoothstep(0.0, 7.0, dSub)) * 0.55;
            }
          }
        }

        // 5. Animated drifting Cloud Shadows (gobo projection!)
        if (uHasClouds > 0.5) {
          diffuseColor.rgb *= surfCloudShadow(vSurfWorldPos.xz, uSurfTime);
        }`,
      )
      .replace(
        '#include <dithering_fragment>',
        `// Subtle aerial perspective glaze on very distant mountains
        float surfDist = length(cameraPosition - vSurfWorldPos);
        float aerial = smoothstep(140.0, 560.0, surfDist) * 0.24;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uHorizonTint, aerial);
        #include <dithering_fragment>`,
      );
  };

  mat.customProgramCacheKey = () => `echoes-terrain-${opts.hasClouds ? 1 : 0}-${opts.isLava ? 1 : 0}-${opts.waterLevel !== undefined ? 1 : 0}`;
  return uniforms;
}

/**
 * Upgrades alpha-masked tree leaf cards via onBeforeCompile with:
 * - Gentle vertex wind sway
 * - Subsurface translucency (golden-green backlit glow!)
 * - Synced cloud shadow darkening
 */
export function patchLeafStandardMaterial(
  mat: THREE.MeshStandardMaterial,
  sunDir: THREE.Vector3,
  hasClouds: boolean,
) {
  const uniforms = {
    uLeafTime: {value: 0},
    uLeafSunDir: {value: sunDir.clone().normalize()},
    uHasClouds: {value: hasClouds ? 1.0 : 0.0},
  };

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uLeafTime;
        varying vec3 vLeafWorldPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 _lOrigin = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          _lOrigin = instanceMatrix * _lOrigin;
        #endif
        vec3 _lWp = (modelMatrix * _lOrigin).xyz;
        float _sway = sin(uLeafTime * 1.85 + _lWp.x * 0.35 + _lWp.z * 0.28) * 0.14;
        transformed.x += _sway * (0.4 + uv.y * 0.6);
        transformed.z += _sway * 0.5 * (0.4 + uv.y * 0.6);`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 _lFull = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          _lFull = instanceMatrix * _lFull;
        #endif
        vLeafWorldPos = (modelMatrix * _lFull).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uLeafTime;
        uniform vec3 uLeafSunDir;
        uniform float uHasClouds;
        varying vec3 vLeafWorldPos;
        ${GLSL_TERRAIN_HELPERS}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Fake inner-crown AO & sunlit outer warmth
        diffuseColor.rgb *= mix(0.76, 1.12, clamp(vMapUv.y, 0.0, 1.0));
        if (uHasClouds > 0.5) {
          diffuseColor.rgb *= surfCloudShadow(vLeafWorldPos.xz, uLeafTime);
        }`,
      )
      .replace(
        '#include <dithering_fragment>',
        `// Subsurface scattering (translucency glow when backlit by sun)
        vec3 _lv = normalize(cameraPosition - vLeafWorldPos + vec3(0.0, 0.0001, 0.0));
        float _sss = pow(clamp(dot(-_lv, normalize(uLeafSunDir)), 0.0001, 1.0), 3.0);
        gl_FragColor.rgb += vec3(0.38, 0.62, 0.14) * _sss * 0.36;
        #include <dithering_fragment>`,
      );
  };

  mat.customProgramCacheKey = () => `echoes-leaf-${hasClouds ? 1 : 0}`;
  return uniforms;
}

/**
 * GPU-wrapped interactive wind grass shader!
 * Replaces the 20k CPU JS loop with mod() wrapping in the vertex shader,
 * plus character parting/bending, root AO, subsurface backlit glow, cloud shadows,
 * and black-hole suction/scorch support.
 */
export function createWindGrassMaterial(
  fogHex: string,
  fogDensity: number,
  sunDir: THREE.Vector3,
  hillHeight: number,
  craterStrength: number,
  hasClouds: boolean,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uSunDir: {value: sunDir.clone().normalize()},
      uFogColor: {value: new THREE.Color(fogHex)},
      uFogDensity: {value: fogDensity},
      uPlayerPos: {value: new THREE.Vector3()},
      uSpan: {value: 56.0},
      uHillHeight: {value: hillHeight},
      uCraterStrength: {value: craterStrength},
      uHasClouds: {value: hasClouds ? 1.0 : 0.0},
      uBhPos: {value: new THREE.Vector3()},
      uBhPower: {value: 0},
      uScorchPos: {value: new THREE.Vector3()},
      uScorchPower: {value: 0},
    },
    vertexShader: `
      attribute vec4 aSeed; // x: localX, y: localZ, z: yaw, w: scale
      varying float vHeight;
      varying vec3 vWorldPos;
      varying float vHue;
      uniform float uTime;
      uniform vec3 uPlayerPos;
      uniform float uSpan;
      uniform float uHillHeight;
      uniform float uCraterStrength;
      uniform vec3 uBhPos;
      uniform float uBhPower;
      uniform vec3 uScorchPos;
      uniform float uScorchPower;

      ${GLSL_TERRAIN_HELPERS}

      void main() {
        vHeight = clamp(position.y / 0.64, 0.0, 1.0);
        vHue = fract(sin(aSeed.x * 12.98 + aSeed.y * 78.23) * 43758.54);

        // GPU ring wrap seamlessly around player — zero CPU matrix uploads!
        float halfS = uSpan * 0.5;
        vec2 wxz;
        wxz.x = uPlayerPos.x + mod(aSeed.x - uPlayerPos.x + halfS, uSpan) - halfS;
        wxz.y = uPlayerPos.z + mod(aSeed.y - uPlayerPos.z + halfS, uSpan) - halfS;

        float wy = surfTerrainHeight(wxz, uHillHeight, uCraterStrength);
        float pathMask = surfDirtPathMask(wxz);
        float onPad = 1.0 - surfSmoothstep(14.5, 16.5, length(wxz - vec2(0.0, -24.0)));
        float valid = step(-2.1, wy) * step(wy, 15.0) * step(pathMask, 0.35) * (1.0 - onPad);

        // Soft circular distance fade at outer edge of grass patch so it never pops in
        float edgeFade = 1.0 - surfSmoothstep(halfS * 0.65, halfS * 0.98, length(wxz - uPlayerPos.xz));
        float sc = aSeed.w * valid * edgeFade;

        // Rotate tuft by per-instance yaw
        float ca = cos(aSeed.z);
        float sa = sin(aSeed.z);
        vec3 lp = position * sc;
        vec3 rotLp = vec3(lp.x * ca - lp.z * sa, lp.y, lp.x * sa + lp.z * ca);

        // Organic traveling wind waves
        float windPhase = wxz.x * 0.09 + wxz.y * 0.07 + uTime * 2.25;
        float sway = (sin(windPhase) * 0.24 + sin(windPhase * 2.35 + vHue * 3.0) * 0.09) * vHeight * vHeight * sc;
        rotLp.x += sway;
        rotLp.z += sway * 0.55;

        vec3 wp = vec3(wxz.x + rotLp.x, wy - 0.04 + rotLp.y, wxz.y + rotLp.z);

        // Interactive bending away from character feet!
        vec2 toPlayer = wp.xz - uPlayerPos.xz;
        float dP = length(toPlayer);
        if (dP < 2.2 && dP > 0.001 && abs(wp.y - uPlayerPos.y) < 2.4) {
          float bend = (1.0 - dP / 2.2) * vHeight;
          wp.xz += (toPlayer / dP) * bend * 0.95;
          wp.y -= bend * 0.25;
        }

        if (uScorchPower > 0.01) {
          float dScorch = length(wp.xz - uScorchPos.xz);
          float burnMask = surfSmoothstep(4.5, 9.0, dScorch);
          wp.y -= (1.0 - burnMask) * uScorchPower * 1.5;
        }
        if (uBhPower > 0.01) {
          vec3 toBh = uBhPos - wp;
          float dBh = length(toBh);
          float pull = max(0.0, 1.0 - dBh / 28.0) * uBhPower * vHeight;
          wp += normalize(toBh + vec3(0.0001)) * pull * 1.85;
        }

        vWorldPos = wp;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: `
      varying float vHeight;
      varying vec3 vWorldPos;
      varying float vHue;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uHasClouds;

      ${GLSL_TERRAIN_HELPERS}

      void main() {
        float patchVar = 0.5 + 0.5 * sin(vWorldPos.x * 0.08) * cos(vWorldPos.z * 0.08);
        vec3 rootCol = vec3(0.18, 0.42, 0.14); // Grounded fake AO at grass root
        vec3 midGreen = mix(vec3(0.38, 0.72, 0.22), vec3(0.56, 0.84, 0.28), patchVar);
        vec3 tipCol = mix(midGreen, vec3(0.76, 0.92, 0.34), vHue * 0.55);
        vec3 col = mix(rootCol, tipCol, pow(max(0.0001, vHeight), 0.62));

        // Subsurface translucency glow when looking toward sun
        vec3 viewDir = normalize(cameraPosition - vWorldPos + vec3(0.0, 0.0001, 0.0));
        float sss = pow(clamp(dot(-viewDir, normalize(uSunDir)), 0.0001, 1.0), 3.0);
        col += vec3(0.45, 0.58, 0.14) * vHeight * (0.28 + sss * 0.55) * max(0.25, uSunDir.y);

        // Synced drifting cloud shadows
        if (uHasClouds > 0.5) {
          col *= surfCloudShadow(vWorldPos.xz, uTime);
        }

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

/**
 * Iridescent thin-film + subsurface glow crystal shader for Nyxia Crystal spires.
 */
export function createCrystalShaderMaterial(
  fogHex: string,
  fogDensity: number,
  sunDir: THREE.Vector3,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uSunDir: {value: sunDir.clone().normalize()},
      uFogColor: {value: new THREE.Color(fogHex)},
      uFogDensity: {value: fogDensity},
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vLocalY;
      void main() {
        vLocalY = clamp(position.y / 7.5, 0.0, 1.0);
        vec4 lp = vec4(position, 1.0);
        vec3 wn = normal;
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp;
          wn = mat3(instanceMatrix) * wn;
        #endif
        vec4 wp = modelMatrix * lp;
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * wn);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vLocalY;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(max(0.0001, 1.0 - ndotv), 2.4);

        // Thin-film iridescence cosine rainbow shift
        vec3 irid = 0.5 + 0.5 * cos(6.28318 * (ndotv * 1.15 + vLocalY * 0.55 + vec3(0.52, 0.72, 0.92)));
        vec3 baseCol = mix(vec3(0.16, 0.08, 0.42), vec3(0.12, 0.72, 0.96), vLocalY);
        float pulse = 0.8 + 0.2 * sin(uTime * 2.2 + vWorldPos.x * 0.2 + vWorldPos.z * 0.2);

        // Inner subsurface core + crisp specular glint
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(0.0001, dot(N, H)), 64.0);
        vec3 col = mix(baseCol, irid, 0.42) * (0.72 + vLocalY * 0.55);
        col += vec3(0.26, 0.85, 1.1) * fresnel * 0.95 * pulse;
        col += vec3(0.85, 0.42, 1.05) * pow(max(0.0001, vLocalY), 2.2) * 0.38 * pulse;
        col += vec3(1.0, 0.96, 1.0) * spec * 1.0;

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 0.94);
      }
    `,
    transparent: true,
  });
}
