import * as THREE from 'three';
import type {SurfaceProfile} from './surfaceWorldData';
import {
  createAtmosphereMaterial,
  createRealisticCloudMaterial,
  createRealisticEarthMaterial,
} from './voidProceduralAssets';

export function getTerrainHeight(x: number, z: number, profile: SurfaceProfile): number {
  const distOrigin = Math.hypot(x, z);
  const padFlatten = THREE.MathUtils.smoothstep(distOrigin, 28, 72);
  const mountainBoost = 1 + THREE.MathUtils.smoothstep(distOrigin, 120, 320) * 0.85;

  const h1 =
    Math.sin(x * 0.018) * Math.cos(z * 0.018) * profile.hillHeight * mountainBoost +
    Math.sin(x * 0.048 + 1.3) * Math.sin(z * 0.042 + 0.7) * (profile.hillHeight * 0.32);

  let craters = 0;
  if (profile.craterStrength > 0) {
    const c1 = Math.max(0, 1 - Math.hypot(x - 75, z + 65) / 40);
    const c2 = Math.max(0, 1 - Math.hypot(x + 95, z - 80) / 52);
    const c3 = Math.max(0, 1 - Math.hypot(x - 130, z - 110) / 34);
    craters -=
      (Math.sin(c1 * Math.PI) + Math.sin(c2 * Math.PI) + Math.sin(c3 * Math.PI)) *
      profile.craterStrength;
  }

  return (h1 + craters) * padFlatten;
}

function createNaturalGroundTexture(): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * size;
    const y = (((Math.sin(i * 78.233) * 43758.5453) % 1) + 1) % 1 * size;
    const r = 36 + (i % 64);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 3200; i++) {
    const x = (((Math.sin(i * 45.164) * 19384.23) % 1) + 1) % 1 * size;
    const y = (((Math.sin(i * 91.713) * 28471.61) % 1) + 1) % 1 * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

export function buildSurfaceEnvironment(
  scene: THREE.Scene,
  profile: SurfaceProfile,
  bodyId: string,
  isLow: boolean,
  sunDir: THREE.Vector3,
) {
  const disposables: {dispose: () => void}[] = [];
  const texLoader = new THREE.TextureLoader();

  if (profile.hasStars) {
    const starPos = new Float32Array(1400 * 3);
    for (let i = 0; i < 1400; i++) {
      const r = 950 + Math.random() * 500;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random());
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 10;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const sMat = new THREE.PointsMaterial({color: '#E2E8F0', size: 2.2});
    scene.add(new THREE.Points(sGeo, sMat));
    disposables.push(sGeo, sMat);
  }

  if (profile.showEarthInSky) {
    const dayTex = texLoader.load('/textures/earth_day.jpg');
    dayTex.colorSpace = THREE.SRGBColorSpace;
    const specTex = texLoader.load('/textures/earth_specular.jpg');
    const cloudTex = texLoader.load('/textures/earth_clouds.png');
    const nightTex = texLoader.load('/textures/earth_night.jpg');
    nightTex.colorSpace = THREE.SRGBColorSpace;
    disposables.push(dayTex, specTex, cloudTex, nightTex);

    const earthSky = new THREE.Group();
    earthSky.position.set(160, 210, -520);
    earthSky.rotation.y = -1.9;
    scene.add(earthSky);

    const eGeo = new THREE.SphereGeometry(85, 48, 48);
    const eMat = createRealisticEarthMaterial(dayTex, nightTex, specTex, cloudTex, sunDir);
    earthSky.add(new THREE.Mesh(eGeo, eMat));
    const cGeo = new THREE.SphereGeometry(86, 40, 40);
    const cMat = createRealisticCloudMaterial(cloudTex, sunDir);
    earthSky.add(new THREE.Mesh(cGeo, cMat));
    const aGeo = new THREE.SphereGeometry(90, 40, 40);
    const aMat = createAtmosphereMaterial(sunDir);
    earthSky.add(new THREE.Mesh(aGeo, aMat));
    disposables.push(eGeo, eMat, cGeo, cMat, aGeo, aMat);
  }

  // Multi-Biome Vertex-Colored Terrain
  const terrainSize = 1100;
  const segs = isLow ? 72 : 128;
  const tGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  tGeo.rotateX(-Math.PI / 2);

  const posAttr = tGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const lowCol = new THREE.Color(profile.lowColor);
  const midCol = new THREE.Color(profile.midColor);
  const peakCol = new THREE.Color(profile.peakColor);
  const snowCol = new THREE.Color('#F1F5F9');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z, profile);
    posAttr.setY(i, y);

    if (y < -2.2) tmpColor.copy(lowCol);
    else if (y < 11) tmpColor.copy(lowCol).lerp(midCol, Math.min(1, ((y + 2.2) / 13.2) * 2.2));
    else if (y < 22) tmpColor.copy(midCol).lerp(peakCol, (y - 11) / 11);
    else tmpColor.copy(peakCol).lerp(bodyId === 'earth' ? snowCol : peakCol, Math.min(1, (y - 22) / 12));

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();

  const groundTex = createNaturalGroundTexture();
  const tMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    bumpMap: groundTex,
    bumpScale: 0.35,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04,
  });
  scene.add(new THREE.Mesh(tGeo, tMat));
  disposables.push(groundTex, tGeo, tMat);

  if (profile.waterLevel !== undefined && profile.waterColor) {
    const waterGeo = new THREE.PlaneGeometry(terrainSize, terrainSize);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: profile.waterColor,
      roughness: 0.14,
      metalness: 0.72,
      transparent: true,
      opacity: 0.85,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = profile.waterLevel;
    scene.add(waterMesh);
    disposables.push(waterGeo, waterMat);
  }

  // Rocks
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  const rockMat = new THREE.MeshStandardMaterial({color: profile.rockColor, roughness: 0.95});
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 120);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 120; i++) {
    const ang = (i / 120) * Math.PI * 2 + (i % 7);
    const dist = 42 + ((i * 41) % 310);
    const rx = Math.cos(ang) * dist;
    const rz = Math.sin(ang) * dist;
    const s = 0.7 + ((i * 13) % 24) * 0.14;
    dummy.position.set(rx, getTerrainHeight(rx, rz, profile) + s * 0.22, rz);
    dummy.rotation.set(i, i * 0.7, 0);
    dummy.scale.set(s * 1.2, s * 0.72, s);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.instanceMatrix.needsUpdate = true;
  scene.add(rocks);
  disposables.push(rockGeo, rockMat);

  // Earth Pine Trees
  if (profile.hasTrees) {
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6);
    const trunkMat = new THREE.MeshStandardMaterial({color: '#5C4033', roughness: 0.95});
    const crownGeo = new THREE.ConeGeometry(2.1, 6.2, 7);
    const crownMat = new THREE.MeshStandardMaterial({color: '#1E5631', roughness: 0.88});
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, 130);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, 130);
    let placed = 0;
    for (let i = 0; i < 400 && placed < 130; i++) {
      const ang = i * 2.39996;
      const dist = 46 + ((i * 17) % 340);
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      const ty = getTerrainHeight(tx, tz, profile);
      if (ty < -1.5 || ty > 14) continue;
      const sc = 0.8 + (i % 5) * 0.18;
      dummy.position.set(tx, ty + 1.1 * sc, tz);
      dummy.rotation.set(0, i, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(tx, ty + 4.4 * sc, tz);
      dummy.updateMatrix();
      crowns.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    trunks.count = placed;
    crowns.count = placed;
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    scene.add(trunks, crowns);
    disposables.push(trunkGeo, trunkMat, crownGeo, crownMat);
  }

  // Landing Pad + Colony Dome Outpost + Distant Science Beacon
  const padY = getTerrainHeight(0, -24, profile);
  const padMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(14.5, 15.5, 0.45, 32),
    new THREE.MeshStandardMaterial({color: '#1E293B', metalness: 0.75, roughness: 0.35}),
  );
  padMesh.position.set(0, padY + 0.22, -24);
  const padRing = new THREE.Mesh(
    new THREE.RingGeometry(13.2, 14.0, 32),
    new THREE.MeshBasicMaterial({color: '#38BDF8', side: THREE.DoubleSide}),
  );
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(0, padY + 0.47, -24);
  scene.add(padMesh, padRing);

  const outY = getTerrainHeight(-38, -34, profile);
  const outpost = new THREE.Group();
  outpost.position.set(-38, outY, -34);
  const dWhite = new THREE.MeshStandardMaterial({color: '#EEF4FA', metalness: 0.35, roughness: 0.35});
  const dNavy = new THREE.MeshStandardMaterial({color: '#14213D', metalness: 0.7, roughness: 0.3});
  const dCyan = new THREE.MeshBasicMaterial({color: '#38BDF8'});
  outpost.add(new THREE.Mesh(new THREE.SphereGeometry(7.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), dWhite));
  const dBase = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.2, 1.4, 24), dNavy);
  dBase.position.y = 0.7;
  outpost.add(dBase);
  const dVisor = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 0.5, 24), dCyan);
  dVisor.position.y = 1.9;
  outpost.add(dVisor);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.85, 16, 8), dNavy);
  tower.position.set(9.5, 8, -3);
  outpost.add(tower);
  const tLight = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), dCyan);
  tLight.position.set(9.5, 16.3, -3);
  outpost.add(tLight);
  scene.add(outpost);

  const by = getTerrainHeight(46, -95, profile);
  const beacon = new THREE.Group();
  beacon.position.set(46, by, -95);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 8, 8), dWhite);
  pole.position.y = 4;
  beacon.add(pole);
  const beaconOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), dCyan);
  beaconOrb.position.y = 8.8;
  beacon.add(beaconOrb);
  scene.add(beacon);

  // 3D Terrain Scanner Ring
  const scanGeo = new THREE.RingGeometry(0.8, 2.0, 64);
  scanGeo.rotateX(-Math.PI / 2);
  const scanMat = new THREE.MeshBasicMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const scanMesh = new THREE.Mesh(scanGeo, scanMat);
  scanMesh.visible = false;
  scene.add(scanMesh);
  disposables.push(scanGeo, scanMat);

  return {
    padY,
    beaconOrb,
    scanRing: {mesh: scanMesh, mat: scanMat, progress: 0, active: false},
    disposables,
  };
}
