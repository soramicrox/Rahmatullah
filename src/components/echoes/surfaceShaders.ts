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
      uLocalUp: {value: new THREE.Vector3(0, 0, 1)},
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
      uniform vec3 uLocalUp;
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
        vec3 up = normalize(uLocalUp);
        float h = clamp(dot(dir, up), 0.0, 1.0);
        vec3 sky = mix(uHorizon, uZenith, pow(h, 0.56));

        float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
        sky += vec3(1.0, 0.86, 0.58) * pow(sunDot, 10.0) * 0.32;
        sky += vec3(1.0, 0.97, 0.86) * smoothstep(0.9965, 0.9992, sunDot) * 1.35;

        if (uHasClouds > 0.5 && h > 0.03) {
          vec3 refA = abs(up.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
          vec3 tX = normalize(cross(refA, up));
          vec3 tZ = normalize(cross(up, tX));
          vec2 pProj = vec2(dot(dir, tX), dot(dir, tZ));
          vec2 uv = pProj / (h + 0.18) * 1.15 + vec2(uTime * 0.014, uTime * 0.007);
          float c = cloudFbm(uv);
          float cloudMask = smoothstep(0.45, 0.70, c) * smoothstep(0.03, 0.22, h);
          vec3 cloudCol = mix(vec3(0.94, 0.97, 1.0), vec3(1.0, 0.96, 0.86), pow(sunDot, 4.0) * 0.45);
          sky = mix(sky, cloudCol, cloudMask * 0.9);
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
      uDeepColor: {value: new THREE.Color(waterHex).multiplyScalar(0.62)},
      uShallowColor: {value: new THREE.Color('#42B4F5')},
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
        vec3 sphereUp = normalize(vWorldPos);
        float wDist = length(cameraPosition - vWorldPos);
        float detailFade = 1.0 - smoothstep(40.0, 170.0, wDist);

        float w1 = sin(vWorldPos.x * 0.42 + vWorldPos.z * 0.35 + uTime * 1.6) * cos(vWorldPos.y * 0.38 - uTime * 1.3);
        float w2 = sin((vWorldPos.x + vWorldPos.z) * 0.85 - uTime * 2.2);

        vec3 refA = abs(sphereUp.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 tX = normalize(cross(refA, sphereUp));
        vec3 tZ = normalize(cross(sphereUp, tX));
        vec3 normal = normalize(sphereUp + tX * (w1 + w2) * 0.045 * detailFade + tZ * (w1 - w2) * 0.045 * detailFade);

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(0.0, dot(normal, viewDir)), 2.6);

        vec3 baseWater = mix(uDeepColor, uShallowColor, 0.28 + fresnel * 0.52);

        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(0.0, dot(normal, halfVec)), 80.0);
        vec3 col = baseWater + vec3(1.0, 0.96, 0.84) * spec * 1.1;

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * wDist * wDist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 0.88);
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
        vHeight = clamp(position.y / 0.72, 0.0, 1.0);
        vec4 localPos = vec4(position, 1.0);

        #ifdef USE_INSTANCING
          vec4 worldBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float camDist = length(cameraPosition - worldBase.xyz);
          float distFade = 1.0 - smoothstep(27.0, 36.0, camDist);
          localPos.y *= distFade;

          float windPhase = worldBase.x * 0.1 + worldBase.z * 0.08 + uTime * 2.4;
          float sway = (sin(windPhase) * 0.22 + sin(windPhase * 2.4) * 0.07) * vHeight * vHeight * distFade;
          localPos.x += sway;
          localPos.z += sway * 0.55;
          vec4 wp = modelMatrix * instanceMatrix * localPos;

          if (uScorchPower > 0.01) {
            float dScorch = length(wp.xyz - uScorchPos);
            float burnMask = smoothstep(4.5, 9.0, dScorch);
            wp.xyz -= normalize(wp.xyz) * (1.0 - burnMask) * uScorchPower * 1.5;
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
        float patchVar = 0.5 + 0.5 * sin(vWorldPos.x * 0.11) * cos(vWorldPos.z * 0.11);
        vec3 rootCol = vec3(0.22, 0.48, 0.16);
        vec3 tipGreen = mix(vec3(0.45, 0.80, 0.23), vec3(0.68, 0.90, 0.30), patchVar);
        vec3 col = mix(rootCol, tipGreen, pow(vHeight, 0.68));

        // Translucent sunlit tip glow
        col += vec3(0.22, 0.28, 0.07) * vHeight * max(0.25, uSunDir.y);

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

// Alpha-Tested Foliage Card Shader with Spherical-Normal Lit Volume & Gentle Wind Flutter!
export function createAlphaLeafCanopyMaterial(
  leafTex: THREE.Texture,
  sunDir: THREE.Vector3,
  fogHex: string,
  fogDensity: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: {value: leafTex},
      uTime: {value: 0},
      uSunDir: {value: sunDir.clone().normalize()},
      uFogColor: {value: new THREE.Color(fogHex)},
      uFogDensity: {value: fogDensity},
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vSphereNormal;
      uniform float uTime;

      void main() {
        vUv = uv;
        vec3 pos = position;

        #ifdef USE_INSTANCING
          vec4 baseW = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float flutter = sin(uTime * 2.8 + baseW.x * 0.6 + baseW.z * 0.5) * 0.14;
          pos.x += flutter * (uv.y - 0.5);
          pos.y += flutter * 0.5 * (uv.x - 0.5);
          vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
          // Outward spherical canopy direction baked into vertex normal / card offset
          vSphereNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * vec3(position.x, position.y + 0.5, 0.45));
        #else
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vSphereNormal = normalize(normal);
        #endif

        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vSphereNormal;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < 0.45) discard;

        vec3 N = normalize(vSphereNormal);
        vec3 L = normalize(uSunDir);
        float ndotl = dot(N, L) * 0.5 + 0.5;
        float leafTone = dot(tex.rgb, vec3(0.33, 0.5, 0.17));

        vec3 shadowCol = vec3(0.16, 0.44, 0.22);
        vec3 midCol = vec3(0.36, 0.72, 0.24);
        vec3 sunCol = vec3(0.68, 0.90, 0.30);

        vec3 col = mix(shadowCol, midCol, smoothstep(0.15, 0.55, ndotl));
        col = mix(col, sunCol, smoothstep(0.58, 0.92, ndotl));
        col *= (0.78 + leafTone * 0.42);

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

export function createMidGrassMaterial(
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
      varying float vHeight;
      varying vec3 vWorldPos;
      uniform float uTime;

      void main() {
        vHeight = clamp(position.y / 0.65, 0.0, 1.0);
        vec4 localPos = vec4(position, 1.0);

        #ifdef USE_INSTANCING
          vec4 worldBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float camDist = length(cameraPosition - worldBase.xyz);
          // Smoothly bridge from near grass (22m) all the way out to 95m!
          float fadeIn = smoothstep(20.0, 30.0, camDist);
          float fadeOut = 1.0 - smoothstep(75.0, 95.0, camDist);
          float vis = fadeIn * fadeOut;
          localPos.y *= vis;

          float sway = sin(worldBase.x * 0.08 + worldBase.z * 0.08 + uTime * 2.1) * 0.2 * vHeight * vis;
          localPos.x += sway;
          vec4 wp = modelMatrix * instanceMatrix * localPos;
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
        float patchVar = 0.5 + 0.5 * sin(vWorldPos.x * 0.08) * cos(vWorldPos.z * 0.08);
        vec3 col = mix(vec3(0.28, 0.58, 0.19), vec3(0.58, 0.84, 0.28), pow(vHeight, 0.7) * (0.7 + patchVar * 0.3));
        col += vec3(0.15, 0.2, 0.05) * vHeight * max(0.25, uSunDir.y);

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}
