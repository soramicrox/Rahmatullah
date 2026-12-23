import * as THREE from 'three';
import {
  createAuroraSkyRibbons,
  createGlowSpriteTexture,
  createSkyLandmarks,
  createVolumetricBeam,
} from './surfaceAtmosphere';
import {
  createCrystalClusterGeometry,
  createDisplacedRockGeometry,
  createFlowMapTexture,
  createFractalTrunkGeometry,
  createGroundDetailPbr,
  createSphericalLeafCardGeometry,
} from './surfaceProceduralPbr';
import {
  createCrystalShaderMaterial,
  createLavaFlowMaterial,
  createSurfaceSkyMaterial,
  createSurfaceWaterMaterial,
  createWindGrassMaterial,
  patchLeafStandardMaterial,
  patchTerrainStandardMaterial,
} from './surfaceShaders';
import {
  buildSmallMagicSettlement,
  createLeafClusterTexture,
} from './surfaceSmallMagicAssets';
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

// Winding dirt footpath leading from spawn toward the cottages & castle tower
function getDirtPathMask(x: number, z: number): number {
  const curveX = (z + 24) * -0.55 + Math.sin(z * 0.065) * 8.5;
  const d1 = Math.abs(x - curveX);
  const inRange1 = z > -56 && z < 34 ? 1 : 0;
  const path1 = inRange1 * (1 - THREE.MathUtils.smoothstep(d1, 2.2, 4.4));

  const d2 = Math.abs(z + 18 - Math.sin(x * 0.07) * 5.0);
  const inRange2 = x > -34 && x < 54 ? 1 : 0;
  const path2 = inRange2 * (1 - THREE.MathUtils.smoothstep(d2, 2.0, 4.0));

  return Math.max(path1, path2);
}

function createGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const angles = [0, 1.48];
  for (let idx = 0; idx < angles.length; idx++) {
    const a = angles[idx];
    const c = Math.cos(a);
    const s = Math.sin(a);
    const ox = (idx - 0.5) * 0.1;
    const oz = ((idx % 2) - 0.5) * 0.1;
    const w = 0.12;
    const h = 0.46 + (idx % 2) * 0.16;
    const lean = 0.11;
    positions.push(
      ox - w * c, 0, oz - w * s,
      ox + w * c, 0, oz + w * s,
      ox - w * 0.12 * c + lean * s, h, oz - w * 0.12 * s + lean * c,
      ox + w * c, 0, oz + w * s,
      ox + w * 0.12 * c + lean * s, h, oz + w * 0.12 * s + lean * c,
      ox - w * 0.12 * c + lean * s, h, oz - w * 0.12 * s + lean * c,
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildSurfaceEnvironment(
  scene: THREE.Scene,
  profile: SurfaceProfile,
  bodyId: string,
  quality: 'low' | 'medium' | 'high',
  sunDir: THREE.Vector3,
  isMobile = false,
) {
  const disposables: {dispose: () => void}[] = [];
  const texLoader = new THREE.TextureLoader();
  const isLow = quality === 'low';
  const isHigh = quality === 'high';
  const hasClouds = bodyId === 'elysia-prime' || bodyId === 'venus' || bodyId === 'mars';
  const glowObjects: THREE.Object3D[] = [];

  let skyMat: THREE.ShaderMaterial | null = null;
  let waterMat: THREE.ShaderMaterial | null = null;
  let lavaMat: THREE.ShaderMaterial | null = null;
  let crystalMat: THREE.ShaderMaterial | null = null;
  let grassMat: THREE.ShaderMaterial | null = null;
  let auroraMat: THREE.ShaderMaterial | null = null;
  let terrainUniforms: {uSurfTime: {value: number}} | null = null;
  let leafUniforms: {uLeafTime: {value: number}} | null = null;
  const beamMats: THREE.ShaderMaterial[] = [];

  let treeDataRef: {
    trunks: THREE.InstancedMesh;
    crowns: THREE.InstancedMesh;
    items: Array<{pos: THREE.Vector3; scale: number; yaw: number; active: boolean}>;
  } | null = null;

  const fogHex = bodyId === 'elysia-prime' ? '#BCE4FA' : profile.fogColor;
  const zenithHex = bodyId === 'elysia-prime' ? '#3B8CE8' : profile.skyColor;

  if (!profile.hasStars) {
    skyMat = createSurfaceSkyMaterial(
      zenithHex,
      fogHex,
      sunDir,
      bodyId === 'elysia-prime' || bodyId === 'venus',
    );
    const skyGeo = new THREE.SphereGeometry(1650, 32, 20);
    scene.add(new THREE.Mesh(skyGeo, skyMat));
    disposables.push(skyGeo, skyMat);
  } else {
    const starCount = isLow ? 900 : 1800;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      const r = 950 + Math.random() * 520;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random());
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 10;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      tmpCol.setHSL(i % 4 === 0 ? 0.58 : i % 5 === 0 ? 0.1 : 0.62, i % 3 === 0 ? 0.45 : 0.12, 0.78 + Math.random() * 0.22);
      starCol[i * 3] = tmpCol.r;
      starCol[i * 3 + 1] = tmpCol.g;
      starCol[i * 3 + 2] = tmpCol.b;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const sMat = new THREE.PointsMaterial({vertexColors: true, size: 2.3, sizeAttenuation: true});
    scene.add(new THREE.Points(sGeo, sMat));
    disposables.push(sGeo, sMat);
  }

  // Iconic sky landmarks (ringed gas giant, twin Mars moons, Aurora on Nyxia)
  createSkyLandmarks(scene, bodyId, sunDir, disposables);
  if (bodyId === 'nyxia-crystal') {
    const aurora = createAuroraSkyRibbons(scene);
    auroraMat = aurora.mat;
    disposables.push(aurora.geo, aurora.mat);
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

  // Multi-Biome Procedural PBR Terrain + Slope Splatting + Cloud Shadows + Caustics + Fake AO!
  const terrainSize = 1100;
  const segs = isLow ? 64 : isMobile ? 88 : isHigh ? 144 : 112;
  const tGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  tGeo.rotateX(-Math.PI / 2);

  const posAttr = tGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const lowCol = new THREE.Color(profile.lowColor);
  const midCol = new THREE.Color(bodyId === 'elysia-prime' ? '#6CC43B' : profile.midColor);
  const peakCol = new THREE.Color(profile.peakColor);
  const dirtCol = new THREE.Color('#C89E6C');
  const snowCol = new THREE.Color('#F1F5F9');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z, profile);
    posAttr.setY(i, y);

    if (y < -2.4) tmpColor.copy(lowCol);
    else if (y < 11) tmpColor.copy(lowCol).lerp(midCol, Math.min(1, (y + 2.4) / 2.4));
    else if (y < 22) tmpColor.copy(midCol).lerp(peakCol, (y - 11) / 11);
    else tmpColor.copy(peakCol).lerp(bodyId === 'elysia-prime' ? snowCol : peakCol, Math.min(1, (y - 22) / 12));

    if (bodyId === 'elysia-prime' && y > -2.2) {
      const pathW = getDirtPathMask(x, z);
      if (pathW > 0.01) tmpColor.lerp(dirtCol, pathW);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();

  const groundPbr = createGroundDetailPbr(bodyId.length * 7 + 3, isLow ? 18 : 28);
  const tMat = new THREE.MeshStandardMaterial({
    map: groundPbr.map,
    normalMap: groundPbr.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: groundPbr.roughnessMap,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04,
  });
  terrainUniforms = patchTerrainStandardMaterial(tMat, {
    rockColorHex: profile.rockColor,
    fogHex,
    hasClouds: hasClouds && !isLow,
    waterLevel: profile.waterLevel,
    isLava: profile.isLava,
  });

  const terrainMesh = new THREE.Mesh(tGeo, tMat);
  terrainMesh.receiveShadow = !isLow;
  scene.add(terrainMesh);
  disposables.push(groundPbr.map, groundPbr.normalMap, groundPbr.roughnessMap, tGeo, tMat);

  // Shared Curl Flow Map for water & lava
  let flowMap: THREE.DataTexture | null = null;
  if (profile.waterLevel !== undefined && profile.waterColor) {
    flowMap = createFlowMapTexture(profile.isLava ? 23 : 7);
    disposables.push(flowMap);

    const waterSegs = profile.isLava ? (isLow ? 24 : 48) : 1;
    const waterGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, waterSegs, waterSegs);
    waterGeo.rotateX(-Math.PI / 2);

    if (profile.isLava) {
      lavaMat = createLavaFlowMaterial(
        flowMap,
        fogHex,
        profile.fogDensity,
        profile.hillHeight,
        profile.craterStrength,
        profile.waterLevel,
      );
      const lavaMesh = new THREE.Mesh(waterGeo, lavaMat);
      lavaMesh.position.y = profile.waterLevel;
      scene.add(lavaMesh);
      disposables.push(waterGeo, lavaMat);
    } else {
      waterMat = createSurfaceWaterMaterial(
        profile.waterColor,
        zenithHex,
        fogHex,
        profile.fogDensity,
        sunDir,
        flowMap,
        profile.hillHeight,
        profile.craterStrength,
        profile.waterLevel,
      );
      const waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.position.y = profile.waterLevel;
      scene.add(waterMesh);
      disposables.push(waterGeo, waterMat);
    }
  }

  // Iridescent Multi-Shard Bioluminescent Crystal Spires on Nyxia Crystal!
  if (profile.hasCrystals) {
    const crysGeo = createCrystalClusterGeometry();
    crystalMat = createCrystalShaderMaterial(fogHex, profile.fogDensity, sunDir);
    const crysCount = isLow ? 55 : 90;
    const crysMesh = new THREE.InstancedMesh(crysGeo, crystalMat, crysCount);
    const cdummy = new THREE.Object3D();
    const crystalGlowTex = createGlowSpriteTexture(
      'rgba(186,230,253,0.9)',
      'rgba(56,189,248,0.45)',
      'rgba(168,85,247,0.0)',
    );
    const crystalGlowMat = new THREE.MeshBasicMaterial({
      map: crystalGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.42,
    });
    const glowDiscGeo = new THREE.PlaneGeometry(7.2, 7.2);
    glowDiscGeo.rotateX(-Math.PI / 2);
    const crystalGlows = new THREE.InstancedMesh(glowDiscGeo, crystalGlowMat, crysCount);

    for (let i = 0; i < crysCount; i++) {
      const ang = i * 2.39996;
      const dist = 24 + ((i * 23) % 240);
      const cx = Math.cos(ang) * dist;
      const cz = Math.sin(ang) * dist;
      const cy = getTerrainHeight(cx, cz, profile);
      const sc = 0.65 + (i % 5) * 0.34;
      cdummy.position.set(cx, cy - 0.35, cz);
      cdummy.rotation.set(((i % 3) - 1) * 0.14, i, ((i % 4) - 1.5) * 0.12);
      cdummy.scale.set(sc, sc * (0.9 + (i % 3) * 0.32), sc);
      cdummy.updateMatrix();
      crysMesh.setMatrixAt(i, cdummy.matrix);

      cdummy.position.set(cx, cy + 0.18, cz);
      cdummy.rotation.set(0, 0, 0);
      cdummy.scale.setScalar(sc * 0.9);
      cdummy.updateMatrix();
      crystalGlows.setMatrixAt(i, cdummy.matrix);
    }
    crysMesh.instanceMatrix.needsUpdate = true;
    crystalGlows.instanceMatrix.needsUpdate = true;
    scene.add(crysMesh, crystalGlows);
    disposables.push(crysGeo, crystalMat, crystalGlowTex, crystalGlowMat, glowDiscGeo);
  }

  // Sculpted Displaced Rocks with Normal + Roughness PBR detail
  const rockGeo = createDisplacedRockGeometry(bodyId === 'mars' ? 3.2 : 1.7);
  const rockMat = new THREE.MeshStandardMaterial({
    color: profile.rockColor,
    normalMap: groundPbr.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: groundPbr.roughnessMap,
    roughness: 0.9,
    metalness: 0.05,
  });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 120);
  rocks.frustumCulled = false;
  rocks.castShadow = !isLow;
  rocks.receiveShadow = !isLow;
  const rockItems: Array<{pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; active: boolean}> = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 120; i++) {
    const ang = (i / 120) * Math.PI * 2 + (i % 7);
    const dist = 42 + ((i * 41) % 310);
    const rx = Math.cos(ang) * dist;
    const rz = Math.sin(ang) * dist;
    const s = 0.7 + ((i * 13) % 24) * 0.14;
    const rPos = new THREE.Vector3(rx, getTerrainHeight(rx, rz, profile) + s * 0.22, rz);
    const rRot = new THREE.Euler(i, i * 0.7, 0);
    const rScale = new THREE.Vector3(s * 1.25, s * 0.72, s);
    rockItems.push({pos: rPos, rot: rRot, scale: rScale, active: true});
    dummy.position.copy(rPos);
    dummy.rotation.copy(rRot);
    dummy.scale.copy(rScale);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.instanceMatrix.needsUpdate = true;
  scene.add(rocks);
  disposables.push(rockGeo, rockMat);

  // Fractal Branching Trees + Spherical-Normal Wind/SSS Leaf Canopies + GPU-Wrapped Grass!
  if (profile.hasTrees) {
    const trunkGeo = createFractalTrunkGeometry();
    const trunkMat = new THREE.MeshStandardMaterial({
      color: '#6E4932',
      normalMap: groundPbr.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.92,
    });
    const leafTex = createLeafClusterTexture();
    const crownGeo = createSphericalLeafCardGeometry(2.85);
    const crownMat = new THREE.MeshStandardMaterial({
      map: leafTex,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.78,
    });
    leafUniforms = patchLeafStandardMaterial(crownMat, sunDir, !isLow);

    const treeCount = isLow ? 75 : 115;
    const leavesPerTree = 16; // Matches surfaceBlackHole.ts destructible indexing
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount * leavesPerTree);
    trunks.frustumCulled = false;
    crowns.frustumCulled = false;
    trunks.castShadow = !isLow;
    crowns.castShadow = !isLow;

    const treeItems: Array<{pos: THREE.Vector3; scale: number; yaw: number; active: boolean}> = [];
    const leafTint = new THREE.Color();
    let placed = 0;

    for (let i = 0; i < 480 && placed < treeCount; i++) {
      const ang = i * 2.39996;
      const dist = 48 + ((i * 17) % 320);
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      const ty = getTerrainHeight(tx, tz, profile);
      if (ty < -1.2 || ty > 14 || getDirtPathMask(tx, tz) > 0.2) continue;
      const sc = 0.85 + (i % 5) * 0.16;

      dummy.position.set(tx, ty - 0.12, tz);
      dummy.rotation.set(0, i, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      treeItems.push({pos: new THREE.Vector3(tx, ty, tz), scale: sc, yaw: i, active: true});

      for (let b = 0; b < leavesPerTree; b++) {
        const la = (b / leavesPerTree) * Math.PI * 2;
        const rad = b < 4 ? 0.6 : 1.72;
        const ly = b < 4 ? 5.25 : 4.05 + (b % 3) * 0.48;
        dummy.position.set(
          tx + Math.cos(la) * rad * sc,
          ty + ly * sc,
          tz + Math.sin(la) * rad * sc,
        );
        dummy.rotation.set((b % 3 - 1) * 0.35, la + i, (b % 2) * 0.35);
        dummy.scale.setScalar(sc * (b < 4 ? 1.1 : 0.94));
        dummy.updateMatrix();
        const cardIdx = placed * leavesPerTree + b;
        crowns.setMatrixAt(cardIdx, dummy.matrix);
        leafTint.set(b < 4 ? '#A3E635' : b % 2 === 0 ? '#5CC43E' : '#3F9632');
        crowns.setColorAt(cardIdx, leafTint);
      }
      placed++;
    }
    trunks.count = placed;
    crowns.count = placed * leavesPerTree;
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    scene.add(trunks, crowns);
    treeDataRef = {trunks, crowns, items: treeItems};
    disposables.push(trunkGeo, trunkMat, leafTex, crownGeo, crownMat);

    // GPU-Wrapped Interactive Grass Carpet (ZERO per-frame JS loops!)
    const grassCount = isMobile
      ? isLow ? 2500 : isHigh ? 6000 : 4200
      : isHigh ? 16000 : isLow ? 4000 : 9000;
    const grassGeo = createGrassTuftGeometry();
    const seeds = new Float32Array(grassCount * 4);
    for (let i = 0; i < grassCount; i++) {
      seeds[i * 4] = ((((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1) * 56 - 28;
      seeds[i * 4 + 1] = ((((Math.sin(i * 78.233) * 43758.5453) % 1) + 1) % 1) * 56 - 28;
      seeds[i * 4 + 2] = (i * 1.73) % (Math.PI * 2);
      seeds[i * 4 + 3] = 0.72 + (i % 5) * 0.14;
    }
    grassGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    grassMat = createWindGrassMaterial(
      fogHex,
      profile.fogDensity,
      sunDir,
      profile.hillHeight,
      profile.craterStrength,
      !isLow,
    );
    const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
    grassMesh.frustumCulled = false;
    scene.add(grassMesh);
    disposables.push(grassGeo, grassMat);

    // Blue & White Wildflowers
    const flowerGeo = new THREE.CircleGeometry(0.18, 5);
    flowerGeo.rotateX(-Math.PI / 2 + 0.35);
    const blueMat = new THREE.MeshBasicMaterial({color: '#60A5FA', side: THREE.DoubleSide});
    const whiteMat = new THREE.MeshBasicMaterial({color: '#FEFCE8', side: THREE.DoubleSide});
    const blueFlowers = new THREE.InstancedMesh(flowerGeo, blueMat, 360);
    const whiteFlowers = new THREE.InstancedMesh(flowerGeo, whiteMat, 260);
    let bf = 0;
    let wf = 0;
    for (let i = 0; i < 900 && (bf < 360 || wf < 260); i++) {
      const ang = i * 2.13;
      const dist = 16 + ((i * 0.31) % 90);
      const fx = Math.cos(ang) * dist;
      const fz = Math.sin(ang) * dist;
      const fy = getTerrainHeight(fx, fz, profile);
      if (fy < -1.5 || fy > 11 || getDirtPathMask(fx, fz) > 0.25 || Math.hypot(fx, fz + 24) < 16) continue;
      dummy.position.set(fx, fy + 0.42, fz);
      dummy.rotation.set(0, i, 0);
      dummy.scale.setScalar(0.85 + (i % 3) * 0.25);
      dummy.updateMatrix();
      if (i % 5 < 3 && bf < 360) blueFlowers.setMatrixAt(bf++, dummy.matrix);
      else if (wf < 260) whiteFlowers.setMatrixAt(wf++, dummy.matrix);
    }
    blueFlowers.count = bf;
    whiteFlowers.count = wf;
    blueFlowers.instanceMatrix.needsUpdate = true;
    whiteFlowers.instanceMatrix.needsUpdate = true;
    scene.add(blueFlowers, whiteFlowers);
    disposables.push(flowerGeo, blueMat, whiteMat);
  }

  // Settlement (Castle Tower + Red Flag + Rotating Windmill + PBR Cottages)
  let windmillHub: THREE.Group | null = null;
  let flagMesh: THREE.Mesh | null = null;
  const hutItems: Array<{mesh: THREE.Group; baseScale: number; active: boolean}> = [];

  if (bodyId === 'elysia-prime') {
    const res = buildSmallMagicSettlement(
      scene,
      (x, z) => getTerrainHeight(x, z, profile),
      isLow,
      disposables,
    );
    hutItems.push(...res.hutItems);
    windmillHub = res.windmillHub;
    flagMesh = res.flagMesh;
  }

  // Landing Pad + Volumetric Ring Beam + Glowing Science Beacon
  const padY = getTerrainHeight(0, -24, profile);
  const padMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(14.5, 15.5, 0.45, 32),
    new THREE.MeshStandardMaterial({
      color: '#1E293B',
      metalness: 0.78,
      roughness: 0.32,
      normalMap: groundPbr.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
    }),
  );
  padMesh.receiveShadow = !isLow;
  padMesh.position.set(0, padY + 0.22, -24);
  const padRing = new THREE.Mesh(
    new THREE.RingGeometry(13.2, 14.0, 48),
    new THREE.MeshBasicMaterial({color: '#38BDF8', side: THREE.DoubleSide}),
  );
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(0, padY + 0.47, -24);
  const padBeam = createVolumetricBeam('#38BDF8', 14.2, 13.5, 6.2, 0.12);
  padBeam.mesh.position.set(0, padY + 0.45, -24);
  beamMats.push(padBeam.mat);
  glowObjects.push(padBeam.mesh);
  scene.add(padMesh, padRing, padBeam.mesh);
  disposables.push(padBeam.geo, padBeam.mat);

  const by = getTerrainHeight(46, -95, profile);
  const beacon = new THREE.Group();
  beacon.position.set(46, by, -95);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.3, 8, 8),
    new THREE.MeshStandardMaterial({color: '#EEF4FA', metalness: 0.5, roughness: 0.35}),
  );
  pole.position.y = 4;
  beacon.add(pole);
  const beaconOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.0, 0),
    new THREE.MeshBasicMaterial({color: '#7DD3FC'}),
  );
  beaconOrb.position.y = 8.8;
  beacon.add(beaconOrb);

  const orbHaloTex = createGlowSpriteTexture(
    'rgba(224,242,254,1)',
    'rgba(56,189,248,0.65)',
    'rgba(14,165,233,0)',
  );
  const orbHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: orbHaloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  orbHalo.position.y = 8.8;
  orbHalo.scale.set(7.5, 7.5, 1);
  glowObjects.push(orbHalo);
  beacon.add(orbHalo);

  const beaconShaft = createVolumetricBeam('#38BDF8', 2.8, 0.55, 48, 0.22);
  beaconShaft.mesh.position.y = 8.8;
  glowObjects.push(beaconShaft.mesh);
  beacon.add(beaconShaft.mesh);
  beamMats.push(beaconShaft.mat);
  scene.add(beacon);
  disposables.push(orbHaloTex, beaconShaft.geo, beaconShaft.mat);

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

  // Kept as no-op because grass wrapping now runs 100% on GPU!
  const updateGrassOrigin = (px: number, pz: number) => {
    if (grassMat) {
      grassMat.uniforms.uPlayerPos.value.x = px;
      grassMat.uniforms.uPlayerPos.value.z = pz;
    }
  };

  let lastGlowState = true;
  const updateEnvironmentShaders = (elapsed: number, playerPos: THREE.Vector3, bloomEnabled = true) => {
    if (skyMat) skyMat.uniforms.uTime.value = elapsed;
    if (waterMat) waterMat.uniforms.uTime.value = elapsed;
    if (lavaMat) lavaMat.uniforms.uTime.value = elapsed;
    if (crystalMat) crystalMat.uniforms.uTime.value = elapsed;
    if (auroraMat) auroraMat.uniforms.uTime.value = elapsed;
    if (terrainUniforms) terrainUniforms.uSurfTime.value = elapsed;
    if (leafUniforms) leafUniforms.uLeafTime.value = elapsed;
    if (grassMat) {
      grassMat.uniforms.uTime.value = elapsed;
      grassMat.uniforms.uPlayerPos.value.copy(playerPos);
    }
    for (const bm of beamMats) {
      bm.uniforms.uTime.value = elapsed;
    }
    if (bloomEnabled !== lastGlowState) {
      lastGlowState = bloomEnabled;
      for (const obj of glowObjects) obj.visible = bloomEnabled;
    }
  };

  return {
    padY,
    beaconOrb,
    windmillHub,
    flagMesh,
    skyMat,
    waterMat,
    grassMat,
    updateGrassOrigin,
    updateEnvironmentShaders,
    destructibles: {rocks, rockItems, treeData: treeDataRef, hutItems},
    scanRing: {mesh: scanMesh, mat: scanMat, progress: 0, active: false},
    disposables,
  };
}
