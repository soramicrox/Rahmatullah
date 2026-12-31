import fs from 'node:fs';
import crypto from 'node:crypto';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node deduplicate-glb.mjs input.glb output.glb');
const file = fs.readFileSync(input);
if (file.readUInt32LE(0) !== 0x46546c67 || file.readUInt32LE(4) !== 2) throw new Error('Expected GLB 2');
const jsonLength = file.readUInt32LE(12);
const doc = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
const binStart = 20 + jsonLength + 8;
const binary = file.subarray(binStart);
const imageMap = [], images = [], hashes = new Map();
for (const image of doc.images || []) {
  const view = doc.bufferViews[image.bufferView];
  const bytes = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
  const hash = crypto.createHash('sha256').update(bytes).digest('hex') + ':' + image.mimeType;
  if (!hashes.has(hash)) { hashes.set(hash, images.length); images.push(image); }
  imageMap.push(hashes.get(hash));
}
doc.images = images;
const textures = [], textureMap = [], textureKeys = new Map();
for (const texture of doc.textures || []) {
  if (texture.source !== undefined) texture.source = imageMap[texture.source];
  const key = JSON.stringify(texture);
  if (!textureKeys.has(key)) { textureKeys.set(key, textures.length); textures.push(texture); }
  textureMap.push(textureKeys.get(key));
}
doc.textures = textures;
function remapTextures(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (key.endsWith('Texture') && child && typeof child.index === 'number') child.index = textureMap[child.index];
    else remapTextures(child);
  }
}
for (const material of doc.materials || []) remapTextures(material);
const used = new Set();
for (const accessor of doc.accessors || []) {
  if (accessor.bufferView !== undefined) used.add(accessor.bufferView);
  if (accessor.sparse) { used.add(accessor.sparse.indices.bufferView); used.add(accessor.sparse.values.bufferView); }
}
for (const image of images) used.add(image.bufferView);
const views = [], viewMap = new Map(), chunks = [];
let offset = 0;
for (const [index, view] of doc.bufferViews.entries()) {
  if (!used.has(index)) continue;
  if (view.buffer !== 0) throw new Error('Only single-buffer GLBs are supported');
  const start = view.byteOffset || 0;
  const bytes = binary.subarray(start, start + view.byteLength);
  viewMap.set(index, views.length);
  views.push({...view, byteOffset: offset});
  chunks.push(bytes); offset += bytes.length;
  const padding = (4 - offset % 4) % 4;
  if (padding) { chunks.push(Buffer.alloc(padding)); offset += padding; }
}
for (const accessor of doc.accessors || []) {
  if (accessor.bufferView !== undefined) accessor.bufferView = viewMap.get(accessor.bufferView);
  if (accessor.sparse) {
    accessor.sparse.indices.bufferView = viewMap.get(accessor.sparse.indices.bufferView);
    accessor.sparse.values.bufferView = viewMap.get(accessor.sparse.values.bufferView);
  }
}
for (const image of images) image.bufferView = viewMap.get(image.bufferView);
doc.bufferViews = views;
doc.buffers[0].byteLength = offset;
const json = Buffer.from(JSON.stringify(doc));
const jsonPadded = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
const bin = Buffer.concat(chunks);
const header = Buffer.alloc(20);
header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + jsonPadded.length + 8 + bin.length, 8);
header.writeUInt32LE(jsonPadded.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
const binHeader = Buffer.alloc(8);
binHeader.writeUInt32LE(bin.length, 0); binHeader.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(output, Buffer.concat([header, jsonPadded, binHeader, bin]));
