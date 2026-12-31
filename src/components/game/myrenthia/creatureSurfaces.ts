import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {Surface} from './humanSurfaces';
import type {Scene} from '@babylonjs/core/scene';
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {Material} from '@babylonjs/core/Materials/material';
import type {RigVariant} from './characterRig';

export function makeCreatureTorso(name: string, scene: Scene, parent: TransformNode,
  mat: Material, w: number, h: number, d: number, variant: RigVariant) {
  const s = new Surface();
  const bulk = variant === 'hulker' || variant === 'boss' ? 1.12 : 1;
  s.rings([
    [0, w * 0.34, d * 0.34],
    [h * 0.15, w * 0.42, d * 0.43],
    [h * 0.36, w * 0.38, d * 0.42],
    [h * 0.62, w * 0.49 * bulk, d * 0.52],
    [h * 0.79, w * 0.55 * bulk, d * 0.47],
    [h * 0.91, w * 0.38, d * 0.35],
    [h, w * 0.20, d * 0.24],
  ], 16);
  // Raised muscle and skin folds are part of the torso mesh.
  for (const side of [-1, 1]) {
    s.oval(side * w * 0.23, h * 0.68, -d * 0.39, w * 0.24, h * 0.16, d * 0.15);
    for (let j = 0; j < 3; j++) {
      s.oval(side * w * 0.16, h * (0.22 + j * 0.12), -d * 0.37,
        w * 0.15, h * 0.068, d * 0.11);
    }
  }
  return s.mesh(name, scene, parent, mat);
}

export function makeCreatureLimb(name: string, scene: Scene, parent: TransformNode,
  mat: Material, len: number, width: number, leg: boolean) {
  const s = new Surface(), w = width / 2;
  s.rings([
    [-len * 1.04, w * 0.8, w * (leg ? 1.8 : 1.05), leg ? w * -0.45 : 0],
    [-len * 0.91, w * 0.95, w * (leg ? 1.45 : 0.95), leg ? w * -0.35 : 0],
    [-len * 0.71, w * 0.66, w * 0.68],
    [-len * 0.49, w * 0.9, w * 0.94],
    [-len * 0.26, w * 1.18, w * 1.10],
    [-len * 0.07, w, w],
    [0, w * 0.6, w * 0.6],
  ], 12);
  return s.mesh(name, scene, parent, mat);
}

export function addCreatureFace(name: string, scene: Scene, head: TransformNode,
  size: number, skin: Material, glow: Material, variant: RigVariant) {
  const skull = new Surface();
  skull.rings([
    [-size * 0.51, size * 0.14, size * 0.18, -size * 0.10],
    [-size * 0.38, size * 0.36, size * 0.34, -size * 0.07],
    [-size * 0.14, size * 0.47, size * 0.44, 0],
    [size * 0.10, size * 0.48, size * 0.45, 0],
    [size * 0.33, size * 0.38, size * 0.36, size * 0.03],
    [size * 0.50, size * 0.02, size * 0.02, size * 0.03],
  ], 16);
  skull.oval(0, -size * 0.28, -size * 0.38, size * 0.31, size * 0.16, size * 0.18);
  for (const side of [-1, 1]) {
    skull.oval(side * size * 0.22, size * 0.17, -size * 0.37,
      size * 0.23, size * 0.10, size * 0.13);
    skull.oval(side * size * 0.37, -size * 0.13, -size * 0.27,
      size * 0.14, size * 0.16, size * 0.14);
  }
  skull.mesh(name + '-skull', scene, head, skin);
  const eyes = new Surface();
  const eyeScale = variant === 'kroco' ? 1.25 : 1;
  for (const side of [-1, 1]) {
    eyes.oval(side * size * 0.22, size * 0.015, -size * 0.43,
      size * 0.11 * eyeScale, size * 0.065 * eyeScale, size * 0.065);
  }
  return eyes.mesh(name + '-eyes', scene, head, glow);
}

// Curved decorative plates sit over the existing cloth and follow the torso pivot.
export function addGuardArmor(name: string, scene: Scene, torso: TransformNode,
  w: number, h: number, d: number, plate: Material, trim: Material) {
  const shell = new Surface();
  shell.rings([
    [h * 0.36, w * 0.422, d * 0.448],
    [h * 0.50, w * 0.48, d * 0.51],
    [h * 0.66, w * 0.514, d * 0.545],
    [h * 0.83, w * 0.555, d * 0.475],
    [h * 0.90, w * 0.432, d * 0.405],
  ], 16, 0.8);
  shell.mesh(name + '-cuirass', scene, torso, plate);
  const edging = new Surface();
  edging.rings([
    [h * 0.355, w * 0.428, d * 0.454],
    [h * 0.385, w * 0.438, d * 0.462],
  ], 16, 0.8);
  edging.rings([
    [h * 0.875, w * 0.482, d * 0.433],
    [h * 0.895, w * 0.444, d * 0.415],
  ], 16, 0.8);
  edging.mesh(name + '-plate-trim', scene, torso, trim);
}

export function makeShoulderPlate(name: string, scene: Scene, parent: TransformNode,
  size: number, mat: Material) {
  const s = new Surface();
  s.rings([
    [-size * 0.21, size * 0.51, size * 0.55],
    [-size * 0.12, size * 0.55, size * 0.58],
    [size * 0.09, size * 0.46, size * 0.49],
    [size * 0.22, size * 0.24, size * 0.27],
    [size * 0.25, size * 0.02, size * 0.02],
  ], 14);
  return s.mesh(name, scene, parent, mat);
}

export function makeGuardHelmet(name: string, scene: Scene, head: TransformNode,
  size: number, mat: Material) {
  const shell = new Surface();
  shell.rings([
    [size * 0.08, size * 0.70, size * 0.70],
    [size * 0.14, size * 0.67, size * 0.66],
    [size * 0.36, size * 0.59, size * 0.59],
    [size * 0.58, size * 0.40, size * 0.41],
    [size * 0.68, size * 0.02, size * 0.02],
  ], 20);
  return shell.mesh(name, scene, head, mat);
}

export function makeGuardBelt(name: string, scene: Scene, torso: TransformNode,
  w: number, h: number, d: number, mat: Material) {
  const belt = new Surface();
  belt.rings([
    [h * 0.06, w * 0.52, d * 0.53],
    [h * 0.09, w * 0.54, d * 0.55],
    [h * 0.20, w * 0.51, d * 0.52],
    [h * 0.22, w * 0.50, d * 0.51],
  ], 16, 0.8);
  return belt.mesh(name, scene, torso, mat);
}

export function makeDrapedCape(name: string, scene: Scene, parent: TransformNode,
  width: number, height: number, mat: Material) {
  const pos: number[] = [], idx: number[] = [], uv: number[] = [];
  const cols = 12, rows = 10;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols, v = j / rows;
    const x = (u - 0.5) * width * (0.83 + v * 0.29);
    const y = -v * height + Math.pow(v, 8) * Math.cos(u * Math.PI * 6) * height * 0.018;
    const z = -v * width * 0.22 + Math.sin(u * Math.PI * 8) * width * (0.018 + v * 0.035);
    pos.push(x, y, z); uv.push(u, v);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + cols + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  // Duplicate the surface for the lining, with independent normals.
  const count = pos.length / 3, original = idx.slice();
  pos.push(...pos.slice()); uv.push(...uv.slice());
  for (let i = 0; i < original.length; i += 3) {
    idx.push(original[i] + count, original[i + 2] + count, original[i + 1] + count);
  }
  const normals: number[] = []; VertexData.ComputeNormals(pos, idx, normals);
  const mesh = new Mesh(name, scene), data = new VertexData();
  data.positions = pos; data.indices = idx; data.normals = normals; data.uvs = uv;
  data.applyToMesh(mesh); mesh.material = mat; mesh.parent = parent;
  return mesh;
}
