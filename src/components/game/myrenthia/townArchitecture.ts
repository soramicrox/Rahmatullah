import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {Material} from '@babylonjs/core/Materials/material';
import type {Scene} from '@babylonjs/core/scene';
import type {MyrenthiaMaterials} from './proceduralTextures';

export function makeTownRoof(name: string, scene: Scene, parent: TransformNode,
  w: number, d: number, base: number, rise: number, material: Material) {
  const x = w / 2 + 0.35, z = d / 2 + 0.35;
  const ridge = Math.max(0.08, x - z * 0.72);
  const corners = [[-x, base, -z], [x, base, -z], [x, base, z], [-x, base, z]];
  const left = [-ridge, base + rise, 0], right = [ridge, base + rise, 0];
  const faces = [
    [corners[0], corners[1], right, left],
    [corners[1], corners[2], right],
    [corners[2], corners[3], left, right],
    [corners[3], corners[0], left],
  ];
  const positions: number[] = [], indices: number[] = [], uvs: number[] = [];
  for (const face of faces) {
    const start = positions.length / 3;
    for (const p of face) positions.push(...p);
    uvs.push(0, 0, 1, 0, 0.85, 1);
    if (face.length === 4) uvs.push(0.15, 1);
    for (let i = 1; i < face.length - 1; i++) indices.push(start, start + i, start + i + 1);
  }
  const normals: number[] = [];
  VertexData.ComputeNormals(positions, indices, normals);
  if (normals[1] < 0) {
    for (let i = 0; i < indices.length; i += 3) {
      const t = indices[i + 1]; indices[i + 1] = indices[i + 2]; indices[i + 2] = t;
    }
    VertexData.ComputeNormals(positions, indices, normals);
  }
  const roof = new Mesh(name, scene);
  const data = new VertexData();
  data.positions = positions; data.indices = indices; data.normals = normals; data.uvs = uvs;
  data.applyToMesh(roof);
  roof.material = material;
  roof.parent = parent;
  return roof;
}

// Merge the fixed facade details by material to keep draw calls low.
export function addTownFacade(name: string, scene: Scene, parent: TransformNode,
  w: number, d: number, h: number, mats: MyrenthiaMaterials) {
  const wood: Mesh[] = [], stone: Mesh[] = [];
  const box = (list: Mesh[], label: string, width: number, height: number, depth: number,
    x: number, y: number, z: number, rotation = 0) => {
    const mesh = MeshBuilder.CreateBox(name + '-' + label, {width, height, depth}, scene);
    mesh.position.set(x, y, z);
    mesh.rotation.z = rotation;
    list.push(mesh);
  };
  for (const side of [-1, 1]) {
    const z = side * (d / 2 + 0.105);
    for (const x of [-w / 2 + 0.13, w / 2 - 0.13]) {
      box(wood, 'post', 0.22, h, 0.19, x, 0.75 + h / 2, z);
    }
    box(wood, 'eave', w + 0.72, 0.22, 0.22, 0, 0.75 + h, z);
    for (const x of [-w * 0.24, w * 0.24]) {
      const y = 0.75 + h * 0.45;
      for (const dx of [-0.49, 0.49]) box(wood, 'jamb', 0.11, 1.2, 0.19, x + dx, y, z);
      box(wood, 'lintel', 1.1, 0.13, 0.2, x, y + 0.54, z);
      box(wood, 'mullion', 0.055, 1, 0.19, x, y, z + side * 0.03);
      box(stone, 'sill', 1.22, 0.15, 0.34, x, y - 0.56, z);
    }
  }
  for (const x of [-w / 2 - 0.07, w / 2 + 0.07]) {
    box(wood, 'side-eave', 0.22, 0.22, d + 0.72, x, 0.75 + h, 0);
    box(wood, 'side-post', 0.18, h, 0.22, x, 0.75 + h / 2, 0);
  }
  for (const x of [-0.68, 0.68]) box(wood, 'door-jamb', 0.14, 2.16, 0.24, x, 1.08, d / 2 + 0.12);
  box(wood, 'door-lintel', 1.5, 0.18, 0.25, 0, 2.12, d / 2 + 0.12);
  box(stone, 'threshold', 1.65, 0.14, 0.65, 0, 0.07, d / 2 + 0.27);
  box(stone, 'chimney', 0.65, h * 0.45, 0.65, w * 0.25, 0.75 + h * 1.7, 0);
  box(stone, 'chimney-cap', 0.85, 0.16, 0.85, w * 0.25, 0.75 + h * 1.925, 0);
  const merge = (parts: Mesh[], material: Material, label: string) => {
    const result = Mesh.MergeMeshes(parts, true, true);
    if (result) { result.name = name + label; result.material = material; result.parent = parent; }
  };
  merge(wood, mats.timberDark, '-timber-details');
  merge(stone, mats.stoneDark, '-stone-details');
}
