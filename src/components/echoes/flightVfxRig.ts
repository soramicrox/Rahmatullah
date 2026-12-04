import * as THREE from 'three';

function createRadialGlowTex(inner: string, mid: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.24, mid);
  grad.addColorStop(0.58, outer);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createThrusterShaderMat(seed: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uPower: {value: 0.25},
      uSeed: {value: seed},
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform float uPower;
      uniform float uSeed;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec3 pos = position;
        float flicker = 1.0 + sin(uTime * 26.0 + pos.z * 7.0 + uSeed) * (0.07 + uPower * 0.06);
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
      uniform float uPower;
      uniform float uSeed;
      void main() {
        float along = clamp(1.0 - vUv.y, 0.0, 1.0);
        float edgeFade = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.25);
        float pulse = 0.82 + 0.18 * sin(uTime * 20.0 + along * 14.0 + uSeed);

        vec3 core = vec3(0.95, 0.99, 1.0);
        vec3 mid = mix(vec3(0.15, 0.72, 1.0), vec3(0.35, 0.9, 1.0), uPower);
        vec3 tail = mix(vec3(0.35, 0.3, 0.95), vec3(0.7, 0.35, 1.0), uPower);

        vec3 col = mix(tail, mid, smoothstep(0.06, 0.55, along));
        col = mix(col, core, smoothstep(0.65, 0.98, along));

        float alpha = pow(along, 1.35) * edgeFade * pulse * (0.25 + uPower * 1.15);
        gl_FragColor = vec4(col * (1.1 + uPower * 0.85), clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function createFlightVfxRig() {
  const rigGroup = new THREE.Group();

  const cyanTex = createRadialGlowTex(
    'rgba(235, 252, 255, 1)',
    'rgba(56, 189, 248, 0.88)',
    'rgba(99, 102, 241, 0.32)',
  );
  const redTex = createRadialGlowTex(
    'rgba(255, 235, 238, 1)',
    'rgba(239, 68, 68, 0.9)',
    'rgba(220, 38, 38, 0)',
  );
  const greenTex = createRadialGlowTex(
    'rgba(224, 255, 245, 1)',
    'rgba(34, 211, 238, 0.9)',
    'rgba(16, 185, 129, 0)',
  );
  const amberTex = createRadialGlowTex(
    'rgba(255, 250, 230, 1)',
    'rgba(255, 176, 32, 0.92)',
    'rgba(245, 158, 11, 0)',
  );

  // Twin Rear Plasma Thrusters (-Z behind normalized 2.8u ship)
  const thrusterMats: THREE.ShaderMaterial[] = [];
  const plumeMeshes: THREE.Mesh[] = [];
  const thrusterHalos: THREE.Sprite[] = [];

  [-0.28, 0.28].forEach((xOffset, idx) => {
    const mat = createThrusterShaderMat(idx * 2.3);
    thrusterMats.push(mat);

    const plumeGeo = new THREE.ConeGeometry(0.16, 1.5, 16, 6, true);
    plumeGeo.rotateX(-Math.PI / 2);
    plumeGeo.translate(0, 0, -0.75);
    const plume = new THREE.Mesh(plumeGeo, mat);
    plume.position.set(xOffset, -0.02, -1.18);
    rigGroup.add(plume);
    plumeMeshes.push(plume);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cyanTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.5,
      }),
    );
    halo.position.set(xOffset, -0.02, -1.22);
    halo.scale.set(0.8, 0.8, 1);
    rigGroup.add(halo);
    thrusterHalos.push(halo);
  });

  // Navigation Blinking Strobe Lights (Port Red, Starboard Cyan, Tail Amber/White)
  const leftStrobe = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: redTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.9,
    }),
  );
  leftStrobe.position.set(-1.25, 0.04, -0.35);
  leftStrobe.scale.set(0.32, 0.32, 1);
  rigGroup.add(leftStrobe);

  const rightStrobe = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: greenTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.9,
    }),
  );
  rightStrobe.position.set(1.25, 0.04, -0.35);
  rightStrobe.scale.set(0.32, 0.32, 1);
  rigGroup.add(rightStrobe);

  const tailBeacon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: amberTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.9,
    }),
  );
  tailBeacon.position.set(0, 0.36, -0.95);
  tailBeacon.scale.set(0.36, 0.36, 1);
  rigGroup.add(tailBeacon);

  let smoothPower = 0.15;

  const update = (elapsed: number, speedNorm: number, isBoosting: boolean, isReversing: boolean) => {
    const targetPower = isBoosting ? 1.25 : isReversing ? 0.08 : 0.15 + speedNorm * 0.65;
    smoothPower += (targetPower - smoothPower) * 0.12;

    for (const m of thrusterMats) {
      m.uniforms.uTime.value = elapsed;
      m.uniforms.uPower.value = smoothPower;
    }

    const lenScale = 0.25 + smoothPower * 1.45;
    const widthScale = 0.65 + smoothPower * 0.45;
    for (const p of plumeMeshes) {
      p.scale.set(widthScale, widthScale, lenScale);
    }

    const haloPulse = 0.88 + Math.sin(elapsed * 18) * 0.12;
    const haloScale = (0.42 + smoothPower * 0.85) * haloPulse;
    for (const h of thrusterHalos) {
      h.scale.set(haloScale, haloScale, 1);
      h.material.opacity = Math.min(1, (0.25 + smoothPower * 0.72) * haloPulse);
    }

    // Realistic rhythmic aviation double-blink strobes
    const cycle = elapsed % 2.0;
    const doubleFlash = (cycle > 0.1 && cycle < 0.22) || (cycle > 0.32 && cycle < 0.44);
    const navPulse = Math.sin(elapsed * 3.0) > 0.2 ? 0.95 : 0.2;

    leftStrobe.material.opacity = navPulse;
    rightStrobe.material.opacity = navPulse;
    tailBeacon.material.opacity = doubleFlash ? 1.0 : 0.12;
    const beaconSize = doubleFlash ? 0.55 : 0.22;
    tailBeacon.scale.set(beaconSize, beaconSize, 1);
  };

  const dispose = () => {
    [cyanTex, redTex, greenTex, amberTex].forEach((t) => t.dispose());
    thrusterMats.forEach((m) => m.dispose());
    plumeMeshes.forEach((p) => p.geometry.dispose());
  };

  return {rigGroup, update, dispose};
}
