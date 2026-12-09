import * as THREE from 'three';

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

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float cloudFbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise2(p);
          p = p * 2.1 + vec2(3.1, 1.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 sky = mix(uHorizon, uZenith, pow(h, 0.58));

        // Sun disc & warm atmospheric scatter halo
        float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
        sky += vec3(1.0, 0.85, 0.55) * pow(sunDot, 10.0) * 0.35;
        sky += vec3(1.0, 0.96, 0.84) * smoothstep(0.9965, 0.9992, sunDot) * 1.4;

        // Soft drifting painterly clouds on Earth/Venus
        if (uHasClouds > 0.5 && dir.y > 0.04) {
          vec2 uv = dir.xz / (dir.y + 0.18) * 1.15 + vec2(uTime * 0.015, uTime * 0.008);
          float c = cloudFbm(uv);
          float cloudMask = smoothstep(0.45, 0.7, c) * smoothstep(0.03, 0.22, dir.y);
          vec3 cloudCol = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.96, 0.86), pow(sunDot, 4.0) * 0.5);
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
  fogHex: string,
  fogDensity: number,
  sunDir: THREE.Vector3,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uDeepColor: {value: new THREE.Color(waterHex).multiplyScalar(0.58)},
      uShallowColor: {value: new THREE.Color('#67CEFF')},
      uSunDir: {value: sunDir.clone().normalize()},
      uFogColor: {value: new THREE.Color(fogHex)},
      uFogDensity: {value: fogDensity},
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
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vWorldPos.xz;
        float w1 = sin(p.x * 0.45 + uTime * 1.8) * cos(p.y * 0.38 - uTime * 1.4);
        float w2 = sin((p.x + p.y) * 0.85 - uTime * 2.4);
        vec3 normal = normalize(vec3((w1 + w2) * 0.09, 1.0, (w1 - w2) * 0.09));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(0.0, dot(normal, viewDir)), 3.0);

        vec3 baseWater = mix(uDeepColor, uShallowColor, 0.28 + fresnel * 0.55);

        // Sparkling sun reflections across ripples
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(0.0, dot(normal, halfVec)), 90.0);
        vec3 col = baseWater + vec3(1.0, 0.95, 0.82) * spec * 1.35;

        // Exponential fog match
        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 0.86);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  });
}

export function createWindGrassMaterial(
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
      uBhPos: {value: new THREE.Vector3()},
      uBhPower: {value: 0},
      uScorchPos: {value: new THREE.Vector3()},
      uScorchPower: {value: 0},
    },
    vertexShader: `
      varying float vHeight;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform vec3 uBhPos;
      uniform float uBhPower;
      uniform vec3 uScorchPos;
      uniform float uScorchPower;

      void main() {
        vHeight = clamp(position.y / 1.15, 0.0, 1.0);
        vec4 localPos = vec4(position, 1.0);

        #ifdef USE_INSTANCING
          vec4 worldBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float windPhase = worldBase.x * 0.08 + worldBase.z * 0.06 + uTime * 2.3;
          float sway = (sin(windPhase) * 0.24 + sin(windPhase * 2.3) * 0.08) * vHeight * vHeight;
          localPos.x += sway;
          localPos.z += sway * 0.55;
          vec4 wp = modelMatrix * instanceMatrix * localPos;
          if (uScorchPower > 0.01) {
            float dScorch = length(wp.xz - uScorchPos.xz);
            float burnMask = smoothstep(4.5, 9.0, dScorch);
            wp.y -= (1.0 - burnMask) * uScorchPower * 1.5;
          }
          if (uBhPower > 0.01) {
            vec3 toBh = uBhPos - wp.xyz;
            float dBh = length(toBh);
            float pull = max(0.0, 1.0 - dBh / 28.0) * uBhPower * vHeight;
            wp.xyz += normalize(toBh + vec3(0.0001)) * pull * 1.85;
          }
        #else
          vec4 wp = modelMatrix * localPos;
        #endif

        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying float vHeight;
      varying vec3 vWorldPos;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;

      void main() {
        float patchVar = 0.5 + 0.5 * sin(vWorldPos.x * 0.09) * cos(vWorldPos.z * 0.09);
        vec3 rootCol = vec3(0.26, 0.56, 0.19);
        vec3 tipGreen = mix(vec3(0.46, 0.80, 0.24), vec3(0.68, 0.90, 0.30), patchVar);
        vec3 col = mix(rootCol, tipGreen, pow(vHeight, 0.65));

        // Bright sunlit meadow warmth on grass tips
        col += vec3(0.24, 0.30, 0.08) * vHeight * max(0.25, uSunDir.y);

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}
