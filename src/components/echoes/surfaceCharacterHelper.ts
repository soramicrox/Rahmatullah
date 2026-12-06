import * as THREE from 'three';

function createAetherWhiteNavyTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#EAEFF5';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#DCE3ED';
  ctx.fillRect(30, 30, 180, 140);
  ctx.fillRect(280, 290, 190, 150);

  ctx.strokeStyle = '#14213D';
  ctx.fillStyle = '#14213D';
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(45, 190);
  ctx.lineTo(195, 110);
  ctx.lineTo(208, 126);
  ctx.lineTo(58, 206);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(62, 222);
  ctx.lineTo(175, 162);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(310, 390);
  ctx.lineTo(460, 325);
  ctx.lineTo(468, 340);
  ctx.lineTo(318, 405);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(335, 420);
  ctx.lineTo(425, 382);
  ctx.stroke();

  ctx.fillRect(360, 88, 34, 6);
  ctx.fillRect(402, 88, 12, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function aimBoneToward(bone: THREE.Bone, childBone: THREE.Bone, targetDir: THREE.Vector3) {
  bone.updateMatrixWorld(true);
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  bone.getWorldPosition(pA);
  childBone.getWorldPosition(pB);
  const curDir = pB.sub(pA).normalize();
  if (curDir.lengthSq() < 0.0001) return;

  const parentQ = new THREE.Quaternion();
  bone.parent?.getWorldQuaternion(parentQ);
  const curWorldQ = new THREE.Quaternion();
  bone.getWorldQuaternion(curWorldQ);

  const delta = new THREE.Quaternion().setFromUnitVectors(curDir, targetDir.clone().normalize());
  const nextWorldQ = delta.multiply(curWorldQ);
  bone.quaternion.copy(parentQ.invert().multiply(nextWorldQ)).normalize();
}

export function computeVisibleBox(obj: THREE.Object3D): THREE.Box3 {
  const box = new THREE.Box3();
  obj.updateMatrixWorld(true);
  obj.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || !child.visible) return;
    let localBox: THREE.Box3 | null = null;
    if (child instanceof THREE.SkinnedMesh) {
      child.skeleton?.update();
      child.computeBoundingBox();
      localBox = child.boundingBox;
    } else {
      if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
      localBox = child.geometry.boundingBox;
    }
    if (localBox && !localBox.isEmpty()) {
      const b = localBox.clone();
      b.applyMatrix4(child.matrixWorld);
      box.union(b);
    }
  });
  return box;
}

export function setupLoadedCharacter(
  model: THREE.Object3D,
  animations: THREE.AnimationClip[],
  charId: string,
) {
  model.updateMatrixWorld(true);

  const findBySub = (sub: string) => {
    let hit: THREE.Bone | null = null;
    model.traverse((o) => {
      if (!hit && o instanceof THREE.Bone && o.name.toLowerCase().includes(sub)) hit = o;
    });
    return hit as THREE.Bone | null;
  };

  // Relax T-pose arms down to sides before caching upright Idle pose
  const armL = findBySub('arm_stretch_l');
  const foreL = findBySub('forearm_stretch_l');
  const handL = findBySub('hand_l');
  const armR = findBySub('arm_stretch_r');
  const foreR = findBySub('forearm_stretch_r');
  const handR = findBySub('hand_r');

  [
    {arm: armL, fore: foreL, hand: handL},
    {arm: armR, fore: foreR, hand: handR},
  ].forEach(({arm, fore, hand}) => {
    if (!arm || !fore) return;
    const pArm = new THREE.Vector3();
    arm.getWorldPosition(pArm);
    const sideSign = pArm.x >= 0 ? 1 : -1;
    aimBoneToward(arm, fore, new THREE.Vector3(sideSign * 0.22, -1, 0.05));
    if (hand) aimBoneToward(fore, hand, new THREE.Vector3(sideSign * 0.14, -1, 0.22));
  });

  const idleBones: Array<{bone: THREE.Bone; quat: THREE.Quaternion}> = [];
  model.traverse((obj) => {
    if (obj instanceof THREE.Bone) {
      idleBones.push({bone: obj, quat: obj.quaternion.clone()});
    }
  });

  let mixer: THREE.AnimationMixer | null = null;
  if (animations && animations.length > 0) {
    const clip = animations[0].clone();
    clip.tracks = clip.tracks.filter(
      (t) => !(t.name.endsWith('.position') && /root|pelvis/i.test(t.name)),
    );
    mixer = new THREE.AnimationMixer(model);
    const action = mixer.clipAction(clip);
    action.play();
    mixer.update(0.05);
  }

  const sharedAetherTex = charId === 'aether' ? createAetherWhiteNavyTexture() : null;

  model.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.frustumCulled = false;

    const meshName = (child.name || '').toLowerCase();
    const mats = Array.isArray(child.material) ? child.material : [child.material];

    if (meshName.includes('ground') || meshName.includes('outline')) {
      child.visible = false;
      return;
    }

    mats.forEach((mat) => {
      if (!mat) return;
      const std = mat as THREE.MeshStandardMaterial;
      const matName = (mat.name || '').toLowerCase();

      if ((matName === 'root' && charId === 'cooper') || matName.includes('outline')) {
        child.visible = false;
        return;
      }

      if (charId === 'aether') {
        const isPureGlow =
          matName.includes('glow') ||
          matName.includes('visor') ||
          matName.includes('glass') ||
          matName.includes('eye') ||
          matName.includes('light');
        if (!isPureGlow) {
          std.map = sharedAetherTex!;
          std.color.set('#EBEFF5');
          std.metalness = 0.2;
          std.roughness = 0.55;
          if ('emissiveIntensity' in std && std.emissiveMap) std.emissiveIntensity = 0.85;
        }
      } else if (charId === 'cooper') {
        if (matName.includes('glass')) {
          std.color.set('#F59E0B');
          std.metalness = 0.92;
          std.roughness = 0.08;
        } else {
          std.color.set('#F1F5F9');
          std.metalness = 0.15;
          std.roughness = 0.5;
        }
      } else if (charId === 'elaina' && 'color' in std && !std.map && !std.emissiveMap) {
        if (std.color.r + std.color.g + std.color.b < 0.06) {
          std.color.set(matName.includes('hair') ? '#E2E8F0' : '#CBD5E1');
        }
      }

      if ('envMapIntensity' in std) std.envMapIntensity = 0.95;
      mat.needsUpdate = true;
    });
  });

  let box = computeVisibleBox(model);
  let size = box.getSize(new THREE.Vector3());

  if (size.z > size.y * 1.45 && size.z > 0.1) {
    model.rotation.x = -Math.PI / 2;
    box = computeVisibleBox(model);
    size = box.getSize(new THREE.Vector3());
  }

  const scale = 2.1 / Math.max(size.y, 0.001);
  model.scale.multiplyScalar(scale);

  const scaledBox = computeVisibleBox(model);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
  model.position.set(
    model.position.x - scaledCenter.x,
    model.position.y - scaledBox.min.y,
    model.position.z - scaledCenter.z,
  );

  return {mixer, idleBones};
}

export function createJetpackVfxRig() {
  const rig = new THREE.Group();

  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.32, 'rgba(56, 189, 248, 0.95)');
  grad.addColorStop(0.68, 'rgba(99, 102, 241, 0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;

  const mats: THREE.ShaderMaterial[] = [];
  const plumes: THREE.Mesh[] = [];
  const halos: THREE.Sprite[] = [];

  // Positioned cleanly OUTSIDE on Aether's twin upper-back green thruster vents!
  [-0.25, 0.25].forEach((xOff, idx) => {
    const pod = new THREE.Group();
    pod.position.set(xOff, 1.6, -0.35);
    pod.rotation.x = 0.45; // Shoot plasma cleanly downward (-Y) and backward (-Z)
    rig.add(pod);

    const mat = new THREE.ShaderMaterial({
      uniforms: {uTime: {value: 0}, uPower: {value: 0}, uSeed: {value: idx * 2.1}},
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
          float f = 1.0 + sin(uTime * 30.0 + pos.y * 9.0 + uSeed) * 0.12;
          pos.xz *= f;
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
          float edge = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 0.85);
          float pulse = 0.82 + 0.18 * sin(uTime * 26.0 + along * 14.0 + uSeed);
          vec3 col = mix(vec3(0.45, 0.35, 1.0), vec3(0.12, 0.88, 1.0), smoothstep(0.05, 0.55, along));
          col = mix(col, vec3(1.0, 1.0, 1.0), smoothstep(0.6, 0.96, along));
          float alpha = pow(along, 0.95) * edge * pulse * uPower * 1.5;
          gl_FragColor = vec4(col * 1.65, clamp(alpha, 0.0, 1.0));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    mats.push(mat);

    const coneGeo = new THREE.ConeGeometry(0.15, 0.95, 16, 6, true);
    coneGeo.rotateX(Math.PI);
    coneGeo.translate(0, -0.475, 0);
    const plume = new THREE.Mesh(coneGeo, mat);
    pod.add(plume);
    plumes.push(plume);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0,
      }),
    );
    halo.scale.set(0.75, 0.75, 1);
    pod.add(halo);
    halos.push(halo);
  });

  // Dynamic cyan plasma light illuminating Aether's back & terrain below!
  const jetLight = new THREE.PointLight('#38BDF8', 0, 12);
  jetLight.position.set(0, 1.35, -0.55);
  rig.add(jetLight);

  let smoothPower = 0;

  const update = (elapsed: number, active: boolean, airborne: boolean) => {
    const target = active ? 1.0 : airborne ? 0.3 : 0.0;
    smoothPower += (target - smoothPower) * 0.22;

    rig.visible = smoothPower > 0.02;
    if (!rig.visible) {
      jetLight.intensity = 0;
      return;
    }

    for (const m of mats) {
      m.uniforms.uTime.value = elapsed;
      m.uniforms.uPower.value = smoothPower;
    }
    const len = 0.4 + smoothPower * 0.72;
    for (const p of plumes) {
      p.scale.set(0.85 + smoothPower * 0.3, len, 0.85 + smoothPower * 0.3);
    }
    const hPulse = 0.86 + Math.sin(elapsed * 24) * 0.14;
    for (const h of halos) {
      h.material.opacity = smoothPower * 0.95 * hPulse;
      const hs = (0.48 + smoothPower * 0.45) * hPulse;
      h.scale.set(hs, hs, 1);
    }
    jetLight.intensity = smoothPower * 3.5 * hPulse;
  };

  const dispose = () => {
    glowTex.dispose();
    mats.forEach((m) => m.dispose());
    plumes.forEach((p) => p.geometry.dispose());
    halos.forEach((h) => h.material.dispose());
  };

  return {rig, update, dispose};
}
