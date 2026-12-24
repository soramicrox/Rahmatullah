import {useEffect, useMemo, useRef, useState} from 'react';
import {
  generateIsoMap,
  getAiLordById,
  getFactionById,
  type MapId,
  type PlayerSlotConfig,
} from './isoData';

/**
 * Live 2D Canvas preview of the actual 64x64 / 80x80 desert map inside the Skirmish Lobby & Trail.
 * Renders terrain, oases, water, cliffs, stone/iron deposits, outposts, and Keep spawn markers.
 */
export function MapMinimapPreview({
  mapId,
  slots,
  className = 'h-32 w-full',
}: {
  mapId: MapId;
  slots: PlayerSlotConfig[];
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [flicker, setFlicker] = useState(false);
  const firstRenderRef = useRef(true);
  const layout = useMemo(() => generateIsoMap(mapId), [mapId]);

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

    const w = canvas.width;
    const h = canvas.height;
    const s = layout.size;
    const cellW = w / s;
    const cellH = h / s;

    ctx.fillStyle = '#0B1628';
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < s; r++) {
      for (let c = 0; c < s; c++) {
        const t = layout.tiles[r]?.[c];
        if (!t) continue;
        let color = '#D9B97E';
        if (t.terrain === 'oasis') color = '#609148';
        else if (t.terrain === 'water') color = '#2F88B0';
        else if (t.terrain === 'rock_ground') color = '#9D8365';
        else if (t.terrain === 'cliff') color = '#6E4C32';
        else if (t.terrain === 'salt') color = '#E7DEC8';

        ctx.fillStyle = color;
        ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW) + 0.3, Math.ceil(cellH) + 0.3);

        if (t.resource === 'tree') {
          ctx.fillStyle = '#2F6A32';
          ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH));
        } else if (t.resource === 'stone') {
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH));
        } else if (t.resource === 'iron') {
          ctx.fillStyle = '#38465A';
          ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH));
        }
      }
    }

    // Outpost markers (gold/slate diamonds)
    for (const op of layout.outpostSpawns) {
      const px = (op.col + 0.5) * cellW;
      const py = (op.row + 0.5) * cellH;
      let fill = '#FDE68A';
      if (op.initialSlot !== null) {
        const slot = slots.find((sl) => sl.slotIndex === op.initialSlot && sl.enabled);
        if (slot) {
          fill = slot.isHuman
            ? getFactionById(slot.factionId ?? 'aurelian').bannerHex
            : getAiLordById(slot.lordId ?? 'emir_tariq').bannerHex;
        }
      }
      ctx.fillStyle = '#0F1E36';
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

    // Keep spawn markers for enabled slots
    for (const slot of slots) {
      if (!slot.enabled) continue;
      const spawn = layout.keepSpawns[slot.slotIndex];
      if (!spawn) continue;
      const px = (spawn.col + 0.5) * cellW;
      const py = (spawn.row + 0.5) * cellH;
      const color = slot.isHuman
        ? getFactionById(slot.factionId ?? 'aurelian').bannerHex
        : getAiLordById(slot.lordId ?? 'emir_tariq').bannerHex;

      ctx.fillStyle = '#0F1E36';
      ctx.beginPath();
      ctx.arc(px, py, 8.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, 6.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0F1E36';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slot.isHuman ? 'P' : `T${slot.team}`, px, py + 0.4);
    }
  }, [layout, slots]);

  return (
    <canvas
      ref={canvasRef}
      width={220}
      height={160}
      className={`block rounded-lg border border-[#C99A4E]/55 bg-[#0B1628] shadow-inner ${flicker ? 'sh-minimap-flicker' : ''} ${className}`}
      aria-label="Live map minimap preview"
    />
  );
}
