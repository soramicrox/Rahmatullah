import {useEffect, useMemo, useRef, useState} from 'react';
import {
  generateIsoMap,
  getAiLordById,
  getFactionById,
  type MapId,
  type PlayerSlotConfig,
} from './isoData';

function hash2D(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const SLOT_SHIELD_HEX: readonly string[] = [
  '#C53030', '#DD6B20', '#D69E2E', '#2B6CB0',
  '#718096', '#805AD5', '#00A3C4', '#2F855A',
];

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Detailed top-down satellite-style minimap preview inspired by Stronghold Crusader.
 * Renders multi-tone sand dunes, wet shorelines, shallow/deep water, shadowed cliffs,
 * textured palm canopies, stone/iron deposits, outposts, and crisp shield spawn pins.
 */
export function MapMinimapPreview({
  mapId,
  slots,
  selectedSlotIndex,
  playerColorHex,
  onClickSpawn,
  className = 'h-32 w-full',
}: {
  mapId: MapId;
  slots: PlayerSlotConfig[];
  selectedSlotIndex?: number;
  playerColorHex?: string;
  onClickSpawn?: (spawnIndex: number) => void;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [flicker, setFlicker] = useState(false);
  const firstRenderRef = useRef(true);
  const layout = useMemo(() => generateIsoMap(mapId), [mapId]);

  const mapSeed = useMemo(() => {
    let h = 2166136261;
    for (let i = 0; i < mapId.length; i++) {
      h ^= mapId.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }, [mapId]);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    setFlicker(true);
    const id = window.setTimeout(() => setFlicker(false), 95);
    return () => window.clearTimeout(id);
  }, [mapId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pxSize = canvas.width; // crisp square canvas (256x256)
    const s = layout.size;
    const img = ctx.createImageData(pxSize, pxSize);
    const data = img.data;

    const tileAt = (c: number, r: number) => {
      if (c < 0 || r < 0 || c >= s || r >= s) return null;
      return layout.tiles[r]?.[c] ?? null;
    };

    const nearTerrain = (c: number, r: number, target: string): boolean => {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dc === 0 && dr === 0) continue;
          if (tileAt(c + dc, r + dr)?.terrain === target) return true;
        }
      }
      return false;
    };

    // High-res per-pixel painterly terrain synthesis
    for (let py = 0; py < pxSize; py++) {
      const fy = (py / pxSize) * s;
      const r = Math.min(s - 1, Math.floor(fy));
      for (let px = 0; px < pxSize; px++) {
        const fx = (px / pxSize) * s;
        const c = Math.min(s - 1, Math.floor(fx));
        const t = tileAt(c, r);
        const grain = (hash2D(px, py, mapSeed) - 0.5) * 18;
        const dune =
          Math.sin(fx * 0.24 + fy * 0.14 + (mapSeed & 7)) * 7 +
          Math.sin(fx * 0.11 - fy * 0.29) * 5;

        let cr = 204;
        let cg = 169;
        let cb = 112;

        if (t) {
          if (t.terrain === 'sand') {
            cr = 207 + dune + grain * 0.8;
            cg = 171 + dune * 0.85 + grain * 0.72;
            cb = 114 + dune * 0.6 + grain * 0.55;
            if (nearTerrain(c, r, 'water')) {
              cr -= 36;
              cg -= 32;
              cb -= 20;
            } else if (nearTerrain(c, r, 'oasis')) {
              cr -= 24;
              cg -= 6;
              cb -= 18;
            }
          } else if (t.terrain === 'oasis') {
            const lush = Math.sin(fx * 0.55 + fy * 0.45) * 8;
            cr = 86 + lush * 0.5 + grain * 0.75;
            cg = 128 + lush + grain * 0.85;
            cb = 58 + grain * 0.55;
            if (nearTerrain(c, r, 'water')) {
              cr -= 14;
              cg -= 6;
              cb -= 8;
            }
          } else if (t.terrain === 'water') {
            const isShore =
              tileAt(c - 1, r)?.terrain !== 'water' ||
              tileAt(c + 1, r)?.terrain !== 'water' ||
              tileAt(c, r - 1)?.terrain !== 'water' ||
              tileAt(c, r + 1)?.terrain !== 'water';
            const ripple = Math.sin(fx * 0.8 + fy * 0.35) * 6;
            if (isShore) {
              cr = 74 + ripple + grain * 0.4;
              cg = 148 + ripple + grain * 0.4;
              cb = 164 + ripple + grain * 0.4;
            } else {
              cr = 28 + ripple * 0.5 + grain * 0.25;
              cg = 94 + ripple * 0.7 + grain * 0.3;
              cb = 136 + ripple + grain * 0.35;
            }
          } else if (t.terrain === 'rock_ground') {
            cr = 142 + dune * 0.6 + grain * 1.1;
            cg = 119 + dune * 0.55 + grain * 0.95;
            cb = 92 + dune * 0.5 + grain * 0.85;
          } else if (t.terrain === 'cliff') {
            // Directional NW->SE sunlit ridge shading
            const nwOpen = tileAt(c - 1, r)?.terrain !== 'cliff' || tileAt(c, r - 1)?.terrain !== 'cliff';
            const seOpen = tileAt(c + 1, r)?.terrain !== 'cliff' || tileAt(c, r + 1)?.terrain !== 'cliff';
            const shade = nwOpen ? 28 : seOpen ? -30 : 0;
            cr = 108 + shade + grain * 1.0;
            cg = 82 + shade * 0.85 + grain * 0.85;
            cb = 58 + shade * 0.7 + grain * 0.7;
          } else if (t.terrain === 'salt') {
            const sparkle = hash2D(px, py, mapSeed ^ 0x55) > 0.94 ? 18 : 0;
            cr = 224 + dune * 0.45 + grain * 0.45 + sparkle;
            cg = 214 + dune * 0.45 + grain * 0.45 + sparkle;
            cb = 192 + dune * 0.4 + grain * 0.4 + sparkle;
          }

          // Cast subtle SE shadow from adjacent cliffs
          if (t.terrain !== 'cliff' && tileAt(c - 1, r - 1)?.terrain === 'cliff') {
            cr -= 32;
            cg -= 28;
            cb -= 22;
          }

          // Textured resources
          if (t.resource === 'tree') {
            const tx = fx - c - 0.5;
            const ty = fy - r - 0.5;
            const dist = Math.hypot(tx, ty);
            if (dist < 0.48) {
              const sun = tx + ty < 0 ? 18 : -16;
              cr = 44 + sun + grain * 0.6;
              cg = 94 + sun + grain * 0.8;
              cb = 38 + grain * 0.4;
            } else if (tx > 0 && ty > 0 && dist < 0.64) {
              cr -= 26;
              cg -= 22;
              cb -= 18;
            }
          } else if (t.resource === 'stone') {
            cr = 178 + grain * 1.15;
            cg = 176 + grain * 1.1;
            cb = 168 + grain * 1.05;
          } else if (t.resource === 'iron') {
            cr = 62 + grain * 0.9;
            cg = 74 + grain * 0.9;
            cb = 92 + grain * 1.0;
          }
        }

        const idx = (py * pxSize + px) * 4;
        data[idx] = clampByte(cr);
        data[idx + 1] = clampByte(cg);
        data[idx + 2] = clampByte(cb);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle medieval vignette frame
    const vig = ctx.createRadialGradient(
      pxSize * 0.5,
      pxSize * 0.5,
      pxSize * 0.34,
      pxSize * 0.5,
      pxSize * 0.5,
      pxSize * 0.72,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(20,12,5,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, pxSize, pxSize);

    const cell = pxSize / s;

    // Tiny outpost diamonds
    for (const op of layout.outpostSpawns) {
      const px = (op.col + 0.5) * cell;
      const py = (op.row + 0.5) * cell;
      let fill = '#FDE68A';
      if (op.initialSlot !== null) {
        const slot = slots.find((sl) => sl.slotIndex === op.initialSlot && sl.enabled);
        if (slot) {
          fill = slot.isHuman
            ? getFactionById(slot.factionId ?? 'aurelian').bannerHex
            : getAiLordById(slot.lordId ?? 'emir_tariq').bannerHex;
        }
      }
      ctx.fillStyle = '#180E06';
      ctx.beginPath();
      ctx.moveTo(px, py - 5);
      ctx.lineTo(px + 5, py);
      ctx.lineTo(px, py + 5);
      ctx.lineTo(px - 5, py);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(px, py - 3.2);
      ctx.lineTo(px + 3.2, py);
      ctx.lineTo(px, py + 3.2);
      ctx.lineTo(px - 3.2, py);
      ctx.closePath();
      ctx.fill();
    }

    // Draw all 8 spawn positions (active shields + ghost markers for open spots)
    for (let i = 0; i < layout.keepSpawns.length; i++) {
      const spawn = layout.keepSpawns[i];
      if (!spawn) continue;
      const slot = slots.find((sl) => sl.slotIndex === i && sl.enabled);
      const px = (spawn.col + 0.5) * cell;
      const py = (spawn.row + 0.5) * cell;
      const isSelected = selectedSlotIndex === i;

      const sw = 7.4;
      const sh = 9.0;
      const drawShield = (oy: number, fillStyle: string, scale = 1) => {
        const w = sw * scale;
        const h = sh * scale;
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        ctx.moveTo(px - w, py - h + oy);
        ctx.lineTo(px + w, py - h + oy);
        ctx.lineTo(px + w, py + oy + h * 0.15);
        ctx.lineTo(px, py + oy + h);
        ctx.lineTo(px - w, py + oy + h * 0.15);
        ctx.closePath();
        ctx.fill();
      };

      if (isSelected) {
        ctx.strokeStyle = '#FFE38A';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(px, py, 13.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (!slot) {
        drawShield(1.5, 'rgba(0,0,0,0.45)', 0.9);
        drawShield(0, '#5E4B32', 0.85);
        drawShield(0, 'rgba(26,18,10,0.72)', 0.65);
        ctx.fillStyle = '#D9C08B';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), px, py - 0.5);
        continue;
      }

      const color = slot.isHuman
        ? (playerColorHex ?? SLOT_SHIELD_HEX[0])
        : (SLOT_SHIELD_HEX[slot.slotIndex] ?? getAiLordById(slot.lordId ?? 'emir_tariq').bannerHex);
      drawShield(2, 'rgba(0,0,0,0.58)', 1.05);
      drawShield(0, isSelected ? '#FFE38A' : '#1B1107', 1.12);
      drawShield(0, color, 0.86);

      ctx.fillStyle = '#FFF7DF';
      ctx.font = 'bold 9px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slot.isHuman ? 'P' : String(slot.slotIndex + 1), px, py - 0.5);
    }
  }, [layout, slots, mapSeed, selectedSlotIndex, playerColorHex]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onClickSpawn || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = ((e.clientX - rect.left) / rect.width) * 256;
    const py = ((e.clientY - rect.top) / rect.height) * 256;
    const cell = 256 / layout.size;
    let bestIdx = -1;
    let bestDist = 24;
    for (let i = 0; i < layout.keepSpawns.length; i++) {
      const sp = layout.keepSpawns[i];
      const d = Math.hypot((sp.col + 0.5) * cell - px, (sp.row + 0.5) * cell - py);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) onClickSpawn(bestIdx);
  };

  return (
    <canvas
      ref={canvasRef}
      width={256}
      height={256}
      onClick={handleCanvasClick}
      title={onClickSpawn ? 'Tap a spawn shield to move/swap the selected player' : undefined}
      className={`block bg-[#19110A] object-contain ${onClickSpawn ? 'cursor-pointer' : ''} ${flicker ? 'sh-minimap-flicker' : ''} ${className}`}
      aria-label="Live map minimap preview"
    />
  );
}
