import * as THREE from 'three';
import type {ShipLivery} from './shipCatalog';

export function ensurePlanarUVs(geometry: THREE.BufferGeometry) {
  if (geometry.attributes.uv) return;
  const pos = geometry.attributes.position;
  if (!pos) return;

  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return;

  const sizeX = Math.max(0.001, box.max.x - box.min.x);
  const sizeZ = Math.max(0.001, box.max.z - box.min.z);
  const uvs = new Float32Array(pos.count * 2);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uvs[i * 2] = (x - box.min.x) / sizeX;
    uvs[i * 2 + 1] = (z - box.min.z) / sizeZ;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

export function createRacingLiveryTexture(
  livery: ShipLivery,
  baseImage?: CanvasImageSource | null,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const primary = livery.primaryHex ?? '#CBD5E1';
  const secondary = livery.secondaryHex;
  const accent = livery.accentHex;

  if (baseImage) {
    // Draw original textured ship skin, then blend dual-tone racing graphics on top
    ctx.drawImage(baseImage, 0, 0, size, size);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = primary;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  } else {
    // Base paint + subtle carbon-fiber micro grid
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < size; y += 16) {
      ctx.fillRect(0, y, size, 4);
    }
  }

  // 1. Bold Diagonal F1/MotoGP Side & Wing Slashes
  ctx.save();
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(0, 140);
  ctx.lineTo(size, 360);
  ctx.lineTo(size, 520);
  ctx.lineTo(0, 300);
  ctx.closePath();
  ctx.fill();

  // Sharp parallel accent pinstripe
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, 315);
  ctx.lineTo(size, 535);
  ctx.lineTo(size, 575);
  ctx.lineTo(0, 355);
  ctx.closePath();
  ctx.fill();

  // Symmetrical opposite slash for folded UV panels
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(0, 680);
  ctx.lineTo(size, 840);
  ctx.lineTo(size, 935);
  ctx.lineTo(0, 775);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Center Longitudinal Twin Racing Stripes
  ctx.fillStyle = secondary;
  ctx.fillRect(size * 0.44, 0, 44, size);
  ctx.fillStyle = accent;
  ctx.fillRect(size * 0.495, 0, 22, size);

  // 3. Caution Chevrons
  ctx.fillStyle = accent;
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(70 + i * 56, 70, 30, 14);
    ctx.fillRect(size - 100 - i * 56, size - 95, 30, 14);
  }

  // 4. Aerospace Sponsor Decals & Racing Number
  const drawBadge = (x: number, y: number, text: string, bg: string, fg: string, fontSize: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(1, 0, -0.22, 1, 0, 0); // Italic motorsport slant
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const w = ctx.measureText(text).width + 44;
    ctx.fillStyle = bg;
    ctx.fillRect(-w / 2, -fontSize * 0.72, w, fontSize * 1.12);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, -fontSize * 0.14);
    ctx.restore();
  };

  drawBadge(270, 250, livery.sponsors[0], '#090D16', '#FFFFFF', 46);
  drawBadge(740, 440, livery.sponsors[1], '#090D16', secondary, 42);
  drawBadge(260, 790, `${livery.sponsors[0]} // ${livery.numberTag}`, accent, '#090D16', 38);
  drawBadge(740, 180, 'EOV // ' + livery.numberTag, secondary, '#090D16', 40);
  drawBadge(730, 815, 'DEEP SPACE FLEET', '#090D16', '#FFFFFF', 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}
