import * as THREE from 'three';
import type {SurfaceProfile} from './surfaceWorldData';
import {getTerrainHeight} from './surfaceTerrainBuilder';

export interface SurfaceDestructibles {
  rocks: THREE.InstancedMesh;
  rockItems: Array<{pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; active: boolean}>;
  treeData: {
    trunks: THREE.InstancedMesh;
    crowns: THREE.InstancedMesh;
    items: Array<{pos: THREE.Vector3; scale: number; yaw: number; active: boolean}>;
  } | null;
  hutItems: Array<{mesh: THREE.Group; baseScale: number; active: boolean}>;
}

interface PulledProp {
  kind: 'rock' | 'tree' | 'hut';
  index: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  rot: THREE.Euler;
  baseScale: number;
  absorbed: boolean;
}

export function createSurfaceBlackHoleSystem(
  scene: THREE.Scene,
  profile: SurfaceProfile,
  isLow: boolean,
  destructibles: SurfaceDestructibles,
) {
  const disposables: {dispose: () => void}[] = [];

  // 1. Gargantua / NASA Black Hole Group (Pearlescent White-Gold Reference!)
  const bhGroup = new THREE.Group();
  bhGroup.visible = false;
  scene.add(bhGroup);

  const coreGeo = new THREE.SphereGeometry(2.15, 36, 36);
  const coreMat = new THREE.MeshBasicMaterial({color: '#000000'});
  bhGroup.add(new THREE.Mesh(coreGeo, coreMat));
  disposables.push(coreGeo, coreMat);

  // Camera-Facing Gravitational Lensing Halo (thin pearlescent white-cream Einstein rings)
  const lensGeo = new THREE.RingGeometry(2.14, 4.95, 72, 1);
  const lensMat = new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}},
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vPos;
      void main() {
        float r = length(vPos);
        float ang = atan(vPos.y, vPos.x);
        float streaks = 0.8 + 0.2 * sin(ang * 6.0 + r * 9.0 - uTime * 3.5);
        float ring1 = exp(-pow((r - 2.26) * 8.5, 2.0));
        float ring2 = exp(-pow((r - 2.75) * 4.2, 2.0)) * 0.72;
        float softHalo = smoothstep(2.14, 2.55, r) * (1.0 - smoothstep(3.1, 4.9, r)) * 0.65;

        vec3 creamWhite = vec3(1.0, 0.98, 0.93);
        vec3 paleGold = vec3(0.96, 0.82, 0.56);
        vec3 warmBronze = vec3(0.68, 0.42, 0.18);

        vec3 col = mix(warmBronze, paleGold, smoothstep(4.6, 2.5, r));
        col = mix(col, creamWhite, clamp(ring1 + ring2 * 0.55, 0.0, 1.0));
        float alpha = clamp((ring1 * 1.25 + ring2 + softHalo) * streaks, 0.0, 1.0);
        gl_FragColor = vec4(col * 1.35, alpha);
      }
    `,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const lensMesh = new THREE.Mesh(lensGeo, lensMat);
  bhGroup.add(lensMesh);
  disposables.push(lensGeo, lensMat);

  // Wide Horizontal Incandescent Accretion Disk crossing cleanly in front of sphere!
  const diskGeo = new THREE.RingGeometry(2.18, 11.2, 72, 1);
  diskGeo.rotateX(-Math.PI / 2 + 0.12);
  const diskMat = new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}},
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vPos;
      void main() {
        float r = length(vPos.xz);
        float ang = atan(vPos.z, vPos.x);
        float swirl1 = 0.5 + 0.5 * sin(ang * 4.0 + r * 3.8 - uTime * 8.0);
        float swirl2 = 0.5 + 0.5 * sin(ang * 9.0 - r * 7.2 - uTime * 12.5);
        float grain = swirl1 * 0.65 + swirl2 * 0.35;

        float innerBlaze = exp(-pow((r - 2.6) * 1.3, 2.0));
        float outerFade = smoothstep(2.18, 2.65, r) * (1.0 - smoothstep(5.5, 11.2, r));

        vec3 blazeWhite = vec3(1.0, 0.98, 0.92);
        vec3 goldCream = vec3(0.98, 0.80, 0.46);
        vec3 bronzeDust = vec3(0.62, 0.34, 0.12);

        vec3 col = mix(bronzeDust, goldCream, grain);
        col = mix(col, blazeWhite, clamp(innerBlaze * 1.1 + grain * 0.35, 0.0, 1.0));
        float alpha = outerFade * (0.38 + grain * 0.65) + innerBlaze * 0.55;
        gl_FragColor = vec4(col * 1.35, clamp(alpha, 0.0, 1.0));
      }
    `,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  bhGroup.add(new THREE.Mesh(diskGeo, diskMat));
  disposables.push(diskGeo, diskMat);

  // 800 Sparkling Golden-White Accretion Dust Grains
  const dustCount = isLow ? 300 : 800;
  const dPos = new Float32Array(dustCount * 3);
  const dAng = new Float32Array(dustCount);
  const dRad = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dAng[i] = Math.random() * Math.PI * 2;
    dRad[i] = 2.3 + Math.random() * 9.5;
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dMat = new THREE.PointsMaterial({
    color: '#FDE6B1',
    size: 0.14,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  bhGroup.add(new THREE.Points(dGeo, dMat));
  disposables.push(dGeo, dMat);

  // 2. Water Suction Vortex Spray (appears ONLY when summoned over lake water!)
  const sprayCount = 160;
  const sPos = new Float32Array(sprayCount * 3);
  const sHeights = new Float32Array(sprayCount);
  const sAngles = new Float32Array(sprayCount);
  for (let i = 0; i < sprayCount; i++) {
    sHeights[i] = Math.random();
    sAngles[i] = Math.random() * Math.PI * 2;
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sMat = new THREE.PointsMaterial({
    color: '#BAE6FD',
    size: 0.34,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const waterSpray = new THREE.Points(sGeo, sMat);
  waterSpray.visible = false;
  scene.add(waterSpray);
  disposables.push(sGeo, sMat);

  // 3A. Land Scorched Crater Mark
  const scorchGeo = new THREE.CircleGeometry(9.5, 48);
  scorchGeo.rotateX(-Math.PI / 2);
  const scorchMat = new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}, uHeat: {value: 0}, uFade: {value: 0}},
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uHeat;
      uniform float uFade;
      void main() {
        float r = length(vUv);
        if (r > 1.0) discard;
        float ang = atan(vUv.y, vUv.x);
        float jagged = 0.84 + 0.14 * sin(ang * 7.0) * cos(r * 6.0);
        float mask = (1.0 - smoothstep(0.55, jagged, r)) * uFade;
        float crack = pow(0.5 + 0.5 * sin(ang * 9.0 + r * 14.0), 4.0) * (1.0 - r);
        vec3 ash = vec3(0.05, 0.04, 0.04);
        vec3 ember = vec3(1.0, 0.35, 0.04) * (1.2 + 0.3 * sin(uTime * 6.0));
        vec3 col = mix(ash, ember, clamp(crack * uHeat * 1.6 + (1.0 - r) * uHeat * 0.45, 0.0, 1.0));
        gl_FragColor = vec4(col, mask * 0.92);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const scorchMesh = new THREE.Mesh(scorchGeo, scorchMat);
  scorchMesh.visible = false;
  scene.add(scorchMesh);
  disposables.push(scorchGeo, scorchMat);

  // 3B. Brief Water Surface Fire Ring (fizzles & extinguishes cleanly!)
  const waterFireGeo = new THREE.RingGeometry(0.4, 7.2, 48, 1);
  waterFireGeo.rotateX(-Math.PI / 2);
  const waterFireMat = new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}, uAlpha: {value: 0}},
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vPos;
      uniform float uTime;
      uniform float uAlpha;
      void main() {
        float r = length(vPos);
        float ang = atan(vPos.y, vPos.x);
        float flame = 0.5 + 0.5 * sin(ang * 8.0 + uTime * 9.0) * cos(r * 2.5 - uTime * 11.0);
        float edge = (1.0 - smoothstep(2.5, 7.2, r)) * smoothstep(0.4, 1.2, r);
        vec3 col = mix(vec3(1.0, 0.25, 0.02), vec3(1.0, 0.85, 0.25), flame);
        gl_FragColor = vec4(col * 1.4, edge * (0.4 + flame * 0.6) * uAlpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const waterFireMesh = new THREE.Mesh(waterFireGeo, waterFireMat);
  waterFireMesh.visible = false;
  scene.add(waterFireMesh);
  disposables.push(waterFireGeo, waterFireMat);

  let active = false;
  let life = 0;
  const maxLife = 6.8;
  let scorchTimer = 0;
  let scorchIsLand = false;
  let waterFireTimer = 0;
  let isOverWaterActive = false;

  const activePulled: PulledProp[] = [];
  const dummy = new THREE.Object3D();
  const pullVec = new THREE.Vector3();

  const summon = (pos: THREE.Vector3) => {
    bhGroup.position.copy(pos);
    bhGroup.visible = true;
    bhGroup.scale.setScalar(0.05);
    active = true;
    life = 0;

    const gy = getTerrainHeight(pos.x, pos.z, profile);
    isOverWaterActive = profile.waterLevel !== undefined && gy < profile.waterLevel;
    if (isOverWaterActive && profile.waterLevel !== undefined) {
      scorchIsLand = false;
      scorchTimer = 0;
      scorchMesh.visible = false;
      waterFireMesh.position.set(pos.x, profile.waterLevel + 0.14, pos.z);
      waterFireMesh.visible = true;
      waterFireTimer = 9.5;
      waterSpray.visible = true;
    } else {
      scorchIsLand = true;
      waterFireTimer = 0;
      waterFireMesh.visible = false;
      waterSpray.visible = false;
      scorchMesh.position.set(pos.x, gy + 0.12, pos.z);
      scorchMesh.visible = true;
      scorchTimer = 24.0;
    }

    // Grab nearby Rocks, Trees, & Abandoned Village Huts within 34m to devour straight inward!
    const pullRadius = 34;
    destructibles.rockItems.forEach((r, idx) => {
      if (!r.active) return;
      if (r.pos.distanceTo(pos) < pullRadius) {
        r.active = false;
        activePulled.push({
          kind: 'rock',
          index: idx,
          pos: r.pos.clone(),
          vel: new THREE.Vector3(),
          spin: new THREE.Vector3(2.5, 3.2, 1.8),
          rot: r.rot.clone(),
          baseScale: r.scale.x,
          absorbed: false,
        });
      }
    });

    if (destructibles.treeData) {
      destructibles.treeData.items.forEach((t, idx) => {
        if (!t.active) return;
        if (t.pos.distanceTo(pos) < pullRadius) {
          t.active = false;
          activePulled.push({
            kind: 'tree',
            index: idx,
            pos: t.pos.clone(),
            vel: new THREE.Vector3(),
            spin: new THREE.Vector3(1.6, 2.2, 1.4),
            rot: new THREE.Euler(0, t.yaw, 0),
            baseScale: t.scale,
            absorbed: false,
          });
        }
      });
    }

    destructibles.hutItems.forEach((h, idx) => {
      if (!h.active) return;
      if (h.mesh.position.distanceTo(pos) < pullRadius) {
        h.active = false;
        activePulled.push({
          kind: 'hut',
          index: idx,
          pos: h.mesh.position.clone(),
          vel: new THREE.Vector3(),
          spin: new THREE.Vector3(0.9, 1.2, 0.8),
          rot: h.mesh.rotation.clone(),
          baseScale: h.baseScale,
          absorbed: false,
        });
      }
    });
  };

  const update = (dt: number, elapsed: number, cameraPos: THREE.Vector3) => {
    let scorchPower = 0;
    if (scorchTimer > 0 && scorchIsLand) {
      scorchTimer -= dt;
      const heat = Math.max(0, (scorchTimer - 14.0) / 10.0);
      const fade = Math.min(1, scorchTimer / 4.0);
      scorchMat.uniforms.uTime.value = elapsed;
      scorchMat.uniforms.uHeat.value = heat;
      scorchMat.uniforms.uFade.value = fade;
      scorchPower = fade;
      if (scorchTimer <= 0) scorchMesh.visible = false;
    }

    if (waterFireTimer > 0) {
      waterFireTimer -= dt;
      waterFireMat.uniforms.uTime.value = elapsed;
      waterFireMat.uniforms.uAlpha.value = Math.min(1, waterFireTimer / 2.2);
      if (waterFireTimer <= 0) waterFireMesh.visible = false;
    }

    // Update all pulled Rocks, Trees, & Village Huts (Straight direct suction + gravity drop if unabsorbed!)
    let rocksDirty = false;
    let treesDirty = false;

    for (let i = activePulled.length - 1; i >= 0; i--) {
      const p = activePulled[i];
      if (p.absorbed) continue;

      if (active) {
        pullVec.copy(bhGroup.position).sub(p.pos);
        const dist = pullVec.length();
        pullVec.normalize();
        const accel = 58 * (1 + 2.8 / Math.max(1.2, dist));
        p.vel.addScaledVector(pullVec, accel * dt);
        p.vel.multiplyScalar(0.95);
        p.pos.addScaledVector(p.vel, dt);
        p.rot.x += p.spin.x * dt;
        p.rot.y += p.spin.y * dt;

        const shrink = dist < 7.5 ? Math.max(0.02, dist / 7.5) : 1;
        const curScale = p.baseScale * shrink;

        if (dist < 2.25) {
          p.absorbed = true;
          if (p.kind === 'hut') {
            destructibles.hutItems[p.index].mesh.visible = false;
          } else if (p.kind === 'rock') {
            dummy.position.set(0, -999, 0);
            dummy.scale.setScalar(0.001);
            dummy.updateMatrix();
            destructibles.rocks.setMatrixAt(p.index, dummy.matrix);
            rocksDirty = true;
          } else if (p.kind === 'tree' && destructibles.treeData) {
            dummy.position.set(0, -999, 0);
            dummy.scale.setScalar(0.001);
            dummy.updateMatrix();
            destructibles.treeData.trunks.setMatrixAt(p.index, dummy.matrix);
            for (let b = 0; b < 16; b++) destructibles.treeData.crowns.setMatrixAt(p.index * 16 + b, dummy.matrix);
            treesDirty = true;
          }
          activePulled.splice(i, 1);
          continue;
        }

        if (p.kind === 'hut') {
          const hm = destructibles.hutItems[p.index].mesh;
          hm.position.copy(p.pos);
          hm.rotation.copy(p.rot);
          hm.scale.setScalar(curScale);
        } else if (p.kind === 'rock') {
          dummy.position.copy(p.pos);
          dummy.rotation.copy(p.rot);
          dummy.scale.set(curScale * 1.15, curScale * 0.8, curScale);
          dummy.updateMatrix();
          destructibles.rocks.setMatrixAt(p.index, dummy.matrix);
          rocksDirty = true;
        } else if (p.kind === 'tree' && destructibles.treeData) {
          dummy.position.copy(p.pos);
          dummy.rotation.copy(p.rot);
          dummy.scale.setScalar(curScale);
          dummy.updateMatrix();
          destructibles.treeData.trunks.setMatrixAt(p.index, dummy.matrix);
          for (let bi = 0; bi < 16; bi++) {
            const la = (bi / 16) * Math.PI * 2;
            const rad = bi < 4 ? 0.6 : 1.72;
            const ly = bi < 4 ? 5.25 : 4.05 + (bi % 3) * 0.48;
            dummy.position.set(
              p.pos.x + Math.cos(la) * rad * curScale,
              p.pos.y + ly * curScale,
              p.pos.z + Math.sin(la) * rad * curScale,
            );
            dummy.rotation.set(p.rot.x, la + p.rot.y, 0);
            dummy.scale.setScalar(curScale * (bi < 4 ? 1.05 : 0.92));
            dummy.updateMatrix();
            destructibles.treeData!.crowns.setMatrixAt(p.index * 16 + bi, dummy.matrix);
          }
          treesDirty = true;
        }
      } else {
        // Black hole ended: any unabsorbed object drops down immediately with real gravity!
        const floorY = getTerrainHeight(p.pos.x, p.pos.z, profile);
        p.vel.y -= 32 * dt;
        p.pos.addScaledVector(p.vel, dt);
        if (p.pos.y <= floorY) {
          p.pos.y = floorY;
          activePulled.splice(i, 1);
        }
        if (p.kind === 'hut') {
          destructibles.hutItems[p.index].mesh.position.copy(p.pos);
        } else if (p.kind === 'rock') {
          dummy.position.copy(p.pos);
          dummy.rotation.copy(p.rot);
          dummy.scale.set(p.baseScale * 1.15, p.baseScale * 0.8, p.baseScale);
          dummy.updateMatrix();
          destructibles.rocks.setMatrixAt(p.index, dummy.matrix);
          rocksDirty = true;
        } else if (p.kind === 'tree' && destructibles.treeData) {
          dummy.position.copy(p.pos);
          dummy.rotation.copy(p.rot);
          dummy.scale.setScalar(p.baseScale);
          dummy.updateMatrix();
          destructibles.treeData.trunks.setMatrixAt(p.index, dummy.matrix);
          treesDirty = true;
        }
      }
    }

    if (rocksDirty) destructibles.rocks.instanceMatrix.needsUpdate = true;
    if (treesDirty && destructibles.treeData) {
      destructibles.treeData.trunks.instanceMatrix.needsUpdate = true;
      destructibles.treeData.crowns.instanceMatrix.needsUpdate = true;
    }

    if (!active) {
      waterSpray.visible = false;
      return {active: false, power: 0, pos: bhGroup.position, scorchPos: scorchMesh.position, scorchPower};
    }

    life += dt;
    if (life >= maxLife) {
      active = false;
      bhGroup.visible = false;
      waterSpray.visible = false;
      return {active: false, power: 0, pos: bhGroup.position, scorchPos: scorchMesh.position, scorchPower};
    }

    const fadeIn = Math.min(1, life / 0.4);
    const fadeOut = life > maxLife - 0.55 ? Math.max(0, (maxLife - life) / 0.55) : 1;
    const power = fadeIn * fadeOut;
    bhGroup.scale.setScalar(0.1 + power * 0.9);

    lensMesh.lookAt(cameraPos);
    lensMat.uniforms.uTime.value = elapsed;
    diskMat.uniforms.uTime.value = elapsed;

    // Spin 800 golden accretion dust particles
    const pAttr = dGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < dustCount; i++) {
      dRad[i] -= dt * (2.6 + (12 - dRad[i]) * 0.4);
      dAng[i] += dt * (2.4 + 10 / Math.max(1.5, dRad[i]));
      if (dRad[i] < 2.15) dRad[i] = 11.4;
      pAttr.setXYZ(
        i,
        Math.cos(dAng[i]) * dRad[i],
        Math.sin(dAng[i] * 2 + i) * 0.14 - Math.cos(dAng[i]) * dRad[i] * 0.08,
        Math.sin(dAng[i]) * dRad[i],
      );
    }
    pAttr.needsUpdate = true;

    // Rising Water Vortex Spray sucked straight UP from lake into the Black Hole!
    if (isOverWaterActive && profile.waterLevel !== undefined) {
      const spAttr = sGeo.getAttribute('position') as THREE.BufferAttribute;
      const wl = profile.waterLevel;
      const topY = bhGroup.position.y;
      for (let i = 0; i < sprayCount; i++) {
        sHeights[i] += dt * (0.9 + (i % 5) * 0.15);
        sAngles[i] += dt * 4.5;
        if (sHeights[i] > 1) sHeights[i] = 0;
        const hNorm = sHeights[i];
        const r = (1 - hNorm) * 4.8 + 0.5;
        spAttr.setXYZ(
          i,
          bhGroup.position.x + Math.cos(sAngles[i]) * r,
          wl + hNorm * (topY - wl),
          bhGroup.position.z + Math.sin(sAngles[i]) * r,
        );
      }
      spAttr.needsUpdate = true;
    }

    return {active: true, power, pos: bhGroup.position, scorchPos: scorchMesh.position, scorchPower};
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {summon, update, dispose};
}
