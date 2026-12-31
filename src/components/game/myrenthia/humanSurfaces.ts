import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {Material} from '@babylonjs/core/Materials/material';
import type {Scene} from '@babylonjs/core/scene';

// Ring coordinates are in local space. Radii describe the horizontal cross-section.
type Ring = readonly [y: number, xRadius: number, zRadius: number, zOffset?: number];

export class Surface {
  positions: number[] = [];
  indices: number[] = [];
  uvs: number[] = [];

  rings(rings: readonly Ring[], segments = 16, power = 1, xOffset = 0) {
    const start = this.positions.length / 3;
    for (let j = 0; j < rings.length; j++) {
      const [y, rx, rz, z = 0] = rings[j];
      for (let i = 0; i <= segments; i++) {
        const a = i / segments * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const curve = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), power);
        this.positions.push(xOffset + rx * curve(c), y, z + rz * curve(s));
        this.uvs.push(i / segments, j / (rings.length - 1));
      }
    }
    for (let j = 0; j < rings.length - 1; j++) {
      for (let i = 0; i < segments; i++) {
        const a = start + j * (segments + 1) + i;
        const b = a + segments + 1;
        this.indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }

  oval(x: number, y: number, z: number, rx: number, ry: number, rz: number) {
    const rings: Ring[] = [];
    for (let i = 0; i <= 6; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 6;
      const r = Math.max(0.001, Math.cos(a));
      rings.push([y + ry * Math.sin(a), rx * r, rz * r, z]);
    }
    this.rings(rings, 10, 1, x);
  }

  mesh(name: string, scene: Scene, parent: TransformNode, material: Material) {
    const mesh = new Mesh(name, scene);
    const normals: number[] = [];
    VertexData.ComputeNormals(this.positions, this.indices, normals);
    // The first vertex lies on the positive X side of the first ring.
    if (normals[0] < 0) {
      for (let i = 0; i < this.indices.length; i += 3) {
        const swap = this.indices[i + 1];
        this.indices[i + 1] = this.indices[i + 2];
        this.indices[i + 2] = swap;
      }
      VertexData.ComputeNormals(this.positions, this.indices, normals);
    }
    const data = new VertexData();
    data.positions = this.positions;
    data.indices = this.indices;
    data.normals = normals;
    data.uvs = this.uvs;
    data.applyToMesh(mesh);
    mesh.parent = parent;
    mesh.material = material;
    return mesh;
  }
}

export function makeClothedTorso(name: string, scene: Scene, parent: TransformNode,
  material: Material, width: number, height: number, depth: number) {
  const surface = new Surface();
  const w = width / 2, d = depth / 2;
  surface.rings([
    [0, w * 1.02, d * 1.02],
    [height * 0.12, w * 1.02, d],
    [height * 0.36, w * 0.81, d * 0.86],
    [height * 0.66, w * 0.99, d * 1.04],
    [height * 0.83, w * 1.08, d * 0.9],
    [height * 0.93, w * 0.72, d * 0.73],
    [height, w * 0.34, d * 0.6],
  ], 16, 0.8);
  return surface.mesh(name, scene, parent, material);
}

export function makeLimb(name: string, scene: Scene, parent: TransformNode,
  material: Material, length: number, width: number, depth: number, leg: boolean) {
  const surface = new Surface();
  const w = width / 2, d = depth / 2;
  surface.rings([
    [-length, w * (leg ? 0.83 : 0.68), d * (leg ? 1.5 : 0.7), leg ? d * 0.48 : 0],
    [-length * 0.93, w * (leg ? 0.85 : 0.72), d * (leg ? 1.42 : 0.75), leg ? d * 0.42 : 0],
    [-length * 0.83, w * 0.77, d * 0.78],
    [-length * 0.52, w * (leg ? 0.95 : 0.8), d * 0.9],
    [-length * 0.23, w * 1.04, d],
    [-length * 0.06, w * 0.92, d * 0.92],
    [0, w * 0.55, d * 0.55],
  ], 12, 0.9);
  return surface.mesh(name, scene, parent, material);
}

export function addHumanFeatures(name: string, scene: Scene, head: TransformNode,
  size: number, skin: Material, hair: Material, eyes: Material) {
  const skinShape = new Surface();
  const rings: Ring[] = [
    [-0.50, 0.14, 0.19, 0.035],
    [-0.43, 0.26, 0.29, 0.035],
    [-0.28, 0.35, 0.34, 0.025],
    [-0.06, 0.42, 0.39, 0.005],
    [0.16, 0.41, 0.38, -0.01],
    [0.34, 0.36, 0.33, -0.015],
    [0.46, 0.22, 0.21, -0.02],
    [0.50, 0.015, 0.015, -0.02],
  ];
  skinShape.rings(rings, 20, 0.88);
  skinShape.oval(0, -0.06, 0.39, 0.085, 0.15, 0.12);
  skinShape.oval(0, -0.54, 0, 0.19, 0.23, 0.19);
  for (const side of [-1, 1]) {
    skinShape.oval(side * 0.41, -0.08, -0.015, 0.085, 0.16, 0.095);
  }
  const attach = (surface: Surface, suffix: string, material: Material) => {
    const mesh = surface.mesh(name + suffix, scene, head, material);
    mesh.scaling.setAll(size);
    return mesh;
  };
  attach(skinShape, '-face', skin);

  const hairShape = new Surface();
  // Short hair with a raised front hairline and a lower back.
  const seg = 20;
  for (let j = 0; j <= 5; j++) {
    const t = j / 5;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2;
      const front = Math.sin(a);
      const bottom = 0.01 + 0.23 * front;
      const y = bottom + (0.52 - bottom) * t;
      const radius = j === 5 ? 0.001 : Math.sqrt(Math.max(0.0001, 1 - Math.pow((y - 0.07) / 0.46, 2)));
      hairShape.positions.push(0.435 * radius * Math.cos(a), y,
        -0.025 + 0.425 * radius * Math.sin(a));
      hairShape.uvs.push(i / seg, t);
    }
  }
  for (let j = 0; j < 5; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    hairShape.indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  for (const side of [-1, 1]) {
    hairShape.oval(side * 0.17, 0.105, 0.361, 0.13, 0.035, 0.045);
    hairShape.oval(side * 0.17, 0.025, 0.397, 0.026, 0.032, 0.018);
  }
  hairShape.oval(0, -0.28, 0.345, 0.10, 0.013, 0.018);
  attach(hairShape, '-hair', hair);
  const eyeShape = new Surface();
  for (const side of [-1, 1]) {
    eyeShape.oval(side * 0.17, 0.025, 0.36, 0.072, 0.039, 0.035);
  }
  attach(eyeShape, '-eyes', eyes);
}

export function addHumanHand(name: string, scene: Scene, shoulder: TransformNode,
  length: number, scale: number, skin: Material, side = 1) {
  const hand = new Surface();
  hand.oval(0, -length - 0.065 * scale, 0, 0.072 * scale, 0.105 * scale, 0.055 * scale);
  hand.oval(side * 0.055 * scale, -length - 0.045 * scale, 0.015 * scale,
    0.035 * scale, 0.065 * scale, 0.037 * scale);
  hand.mesh(name, scene, shoulder, skin);
}
