import type {BannerSymbolId} from './MedievalUI';
import {
  EXTRACTED_BANNER_EMBLEM_URLS,
  EXTRACTED_PREVIEW_BANNER_BLANK,
  EXTRACTED_PREVIEW_BANNER_ROYAL,
} from './extractedAssets';

const composedCache = new Map<string, string>();
const imgCache = new Map<string, Promise<HTMLImageElement>>();

function loadImg(url: string): Promise<HTMLImageElement> {
  const existing = imgCache.get(url);
  if (existing) return existing;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imgCache.delete(url);
      reject(new Error(`Failed to load ${url}`));
    };
    img.src = url;
  });
  imgCache.set(url, p);
  return p;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return [30, 58, 112];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Recolors ONLY the woven blue cloth pixels of preview_banner_blank.webp while
 * leaving embroidered gold borders, brass rod, finial, and wood texture 100%
 * untouched, then composites the razor-sharp isolated heraldic emblem centered
 * with subtle woven depth. Results are cached in memory by symbol + hex color.
 */
export async function composePreviewBanner(
  symbol: BannerSymbolId,
  colorHex: string,
): Promise<string> {
  const normColor = colorHex.trim().toLowerCase();
  if (symbol === 'crown' && normColor === '#1e3a70') {
    return EXTRACTED_PREVIEW_BANNER_ROYAL;
  }

  const key = `${symbol}|${normColor}`;
  const cached = composedCache.get(key);
  if (cached) return cached;

  const [blankImg, emblemImg] = await Promise.all([
    loadImg(EXTRACTED_PREVIEW_BANNER_BLANK),
    loadImg(EXTRACTED_BANNER_EMBLEM_URLS[symbol]),
  ]);

  const w = blankImg.naturalWidth || blankImg.width;
  const h = blankImg.naturalHeight || blankImg.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return EXTRACTED_PREVIEW_BANNER_ROYAL;

  ctx.drawImage(blankImg, 0, 0, w, h);

  // Recolor ONLY blue woven fabric pixels (skip gold embroidery, brass rod & finial)
  if (normColor !== '#1e3a70') {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const [tr, tg, tb] = hexToRgb(normColor);
    const baseLum = 0.299 * 36 + 0.587 * 52 + 0.114 * 86;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a === 0) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // Preserve warm gold/brass trim, embroidered edges, and wooden pole untouched!
      const blueExcess = b - r;
      if (blueExcess <= 4 || (r > 130 && g > 100 && r > b)) continue;

      // Soft weight near blue/gold boundary so anti-aliased embroidery edges stay silky
      const weight = Math.min(1, Math.max(0, (blueExcess - 4) / 22));
      const pxLum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Preserve authentic woven cloth shadows, creases & fold highlights
      const shade = Math.max(0.28, Math.min(1.65, pxLum / baseLum));

      const nr = Math.min(255, Math.max(0, tr * shade));
      const ng = Math.min(255, Math.max(0, tg * shade));
      const nb = Math.min(255, Math.max(0, tb * shade));

      data[i] = Math.round(r * (1 - weight) + nr * weight);
      data[i + 1] = Math.round(g * (1 - weight) + ng * weight);
      data[i + 2] = Math.round(b * (1 - weight) + nb * weight);
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // Composite the clean isolated heraldic emblem centered inside the embroidered cloth area
  const clothCx = w * 0.486;
  const clothCy = h * 0.398;
  const maxBox = symbol === 'crown' ? w * 0.48 : w * 0.44;
  const ew = emblemImg.naturalWidth || emblemImg.width;
  const eh = emblemImg.naturalHeight || emblemImg.height;
  const scale = maxBox / Math.max(ew, eh);
  const drawW = ew * scale;
  const drawH = eh * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(emblemImg, clothCx - drawW / 2, clothCy - drawH / 2, drawW, drawH);
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  composedCache.set(key, dataUrl);
  return dataUrl;
}
