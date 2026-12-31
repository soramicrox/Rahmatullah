import {Color3} from '@babylonjs/core/Maths/math.color';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {Scene} from '@babylonjs/core/scene';
import {Surface} from './humanSurfaces';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';

export function addWildlife(scene: Scene, parent: TransformNode, sampleY: (x: number, z: number) => number, low: boolean) {
  const coat = new PBRMaterial('deer-coat', scene);
  coat.albedoColor = new Color3(0.35, 0.20, 0.095); coat.roughness = 0.95; coat.metallic = 0;
  const pale = new PBRMaterial('deer-markings', scene);
  pale.albedoColor = new Color3(0.65, 0.51, 0.34); pale.roughness = 1; pale.metallic = 0;
  const dark = new PBRMaterial('deer-hooves', scene);
  dark.albedoColor = new Color3(0.075, 0.055, 0.04); dark.roughness = 0.8; dark.metallic = 0;
  const tilt = (surface: Surface, x: number, y: number, z: number, rx: number, ry: number, rz: number, angle: number) => {
    const start = surface.positions.length;
    surface.oval(x, y, z, rx, ry, rz);
    const c = Math.cos(angle), s = Math.sin(angle);
    for (let i = start; i < surface.positions.length; i += 3) {
      const dy = surface.positions[i + 1] - y, dz = surface.positions[i + 2] - z;
      surface.positions[i + 1] = y + dy * c - dz * s;
      surface.positions[i + 2] = z + dy * s + dz * c;
    }
  };
  const locations = [[-26, 91], [-23, 95], [48, 79], [-91, -24], [91, -36]];
  locations.slice(0, low ? 3 : 5).forEach(([x, z], i) => {
    const root = new TransformNode('deer-' + i, scene);
    root.parent = parent; root.position.set(x, sampleY(x, z) - 0.08, z);
    root.rotation.y = i * 1.73 + 0.4;
    const scale = i === 1 ? 0.72 : 1;
    root.scaling.setAll(scale);
    const body = new Surface(), markings = new Surface(), feet = new Surface();
    body.oval(0, 1.14, 0, 0.32, 0.42, 0.69);
    body.oval(0, 1.17, -0.38, 0.31, 0.4, 0.36);
    tilt(body, 0, 1.52, 0.47, 0.19, 0.46, 0.20, 0.48);
    body.oval(0, 1.83, 0.69, 0.19, 0.23, 0.27);
    body.oval(0, 1.77, 0.88, 0.15, 0.13, 0.23);
    feet.oval(0, 1.79, 1.06, 0.105, 0.075, 0.075);
    for (const side of [-1, 1]) {
      tilt(body, side * 0.19, 2.01, 0.61, 0.085, 0.21, 0.07, -0.28);
      feet.oval(side * 0.165, 1.87, 0.81, 0.038, 0.045, 0.04);
      for (const zz of [-0.43, 0.42]) {
        const xx = side * 0.19;
        tilt(body, xx, 0.85, zz, 0.13, 0.35, 0.14, zz < 0 ? -0.14 : 0.08);
        tilt(body, xx, 0.40, zz + (zz < 0 ? 0.05 : -0.02), 0.063, 0.34, 0.07, 0.04);
        feet.oval(xx, 0.105, zz + 0.035, 0.08, 0.10, 0.12);
      }
    }
    tilt(markings, 0, 1.24, -0.68, 0.13, 0.19, 0.10, -0.3);
    markings.oval(0, 1.55, 0.66, 0.14, 0.18, 0.12);
    body.mesh('deer-body-' + i, scene, root, coat);
    markings.mesh('deer-markings-' + i, scene, root, pale);
    feet.mesh('deer-details-' + i, scene, root, dark);
  });

  const birds: TransformNode[] = [], wings: Array<[Mesh, Mesh]> = [];
  const birdMat = new PBRMaterial('bird-plumage', scene);
  birdMat.albedoColor = new Color3(0.22, 0.25, 0.27);
  birdMat.metallic = 0; birdMat.roughness = 0.9; birdMat.backFaceCulling = false;
  for (let n = 0; n < (low ? 3 : 5); n++) {
    const root = new TransformNode('bird-' + n, scene); root.parent = parent;
    const body = new Surface();
    body.oval(0, 0, 0, 0.10, 0.105, 0.23);
    body.oval(0, 0.045, 0.19, 0.085, 0.085, 0.095);
    const b = body.mesh('bird-body-' + n, scene, root, birdMat);
    b.useVertexColors = false;
    const pair: Mesh[] = [];
    for (const side of [-1, 1]) {
      const p = [0, 0, 0.10, side * 0.27, 0.07, 0.13, side * 0.55, 0.03, 0.02,
        side * 0.76, -0.015, -0.18, side * 0.45, 0.015, -0.12,
        side * 0.22, -0.015, -0.19, 0, 0, -0.11];
      const idx = [0, 1, 6, 1, 5, 6, 1, 2, 4, 1, 4, 5, 2, 3, 4];
      const normals: number[] = []; VertexData.ComputeNormals(p, idx, normals);
      const mesh = new Mesh('bird-wing-' + n + '-' + side, scene), data = new VertexData();
      data.positions = p; data.indices = idx; data.normals = normals;
      data.applyToMesh(mesh); mesh.material = birdMat; mesh.parent = root; pair.push(mesh);
    }
    birds.push(root); wings.push([pair[0], pair[1]]);
  }
  let time = 0;
  scene.onBeforeRenderObservable.add(() => {
    time += Math.min(0.05, scene.getEngine().getDeltaTime() / 1000);
    birds.forEach((bird, i) => {
      const a = time * (0.17 + i * 0.012) + i * 1.7;
      bird.position.set(Math.cos(a) * (22 + i * 3), 13 + i * 1.6 + Math.sin(a * 2) * 1.2,
        -12 + Math.sin(a) * (23 + i * 3));
      bird.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
      bird.rotation.z = Math.sin(a) * 0.12;
      const flap = Math.sin(time * 8 + i) * (0.18 + 0.28 * Math.max(0, Math.sin(time * 0.7 + i)));
      wings[i][0].rotation.z = -flap; wings[i][1].rotation.z = flap;
    });
  });
}
