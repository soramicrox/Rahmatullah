import bootBgUrl from '../../../assets/images/myrenthia_boot_bg_1798692606731.jpg';
import menuBgUrl from '../../../assets/images/myrenthia_menu_bg_clean_1798692607649.jpg';
import worldLoadingBgUrl from '../../../assets/images/myrenthia_world_loading_bg_1798692136100.jpg';
import {
  createNewMyrenthiaSave,
  readMyrenthiaSave,
  touchMyrenthiaSave,
} from './storage';
import type {
  LoadProgress,
  MenuAssets,
  MyrenthiaLaunchMode,
  WorldAssets,
} from './types';

interface PipelineTask {
  label: string;
  weight: number;
  run: (signal: AbortSignal) => Promise<void>;
}

/** Yields one animation frame so the browser paints real progress transitions. */
function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function assertNotAborted(signal: AbortSignal): void {
  if (signal.aborted) {
    throw new DOMException('Preload cancelled', 'AbortError');
  }
}

async function decodeImageAsset(src: string, signal: AbortSignal): Promise<HTMLImageElement> {
  assertNotAborted(signal);
  const img = new Image();
  img.decoding = 'async';

  const waitLoad = () =>
    new Promise<void>((resolve, reject) => {
      if (img.complete && img.naturalWidth > 0) {
        resolve();
        return;
      }
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    });

  img.src = src;

  if (typeof img.decode === 'function') {
    try {
      await img.decode();
    } catch {
      await waitLoad();
    }
  } else {
    await waitLoad();
  }

  assertNotAborted(signal);
  return img;
}

function createSoftGlowSprite(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(255, 206, 122, 0.78)');
  grad.addColorStop(0.28, 'rgba(229, 152, 54, 0.36)');
  grad.addColorStop(0.62, 'rgba(176, 92, 24, 0.11)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function createFogSprite(width: number, height: number, seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };

  for (let i = 0; i < 30; i += 1) {
    const cx = rand() * width;
    const cy = rand() * height;
    const rx = width * (0.14 + rand() * 0.25);
    const alpha = 0.038 + rand() * 0.062;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    grad.addColorStop(0, `rgba(218, 224, 232, ${alpha})`);
    grad.addColorStop(0.55, `rgba(182, 194, 206, ${alpha * 0.45})`);
    grad.addColorStop(1, 'rgba(182, 194, 206, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - rx, cy - rx, rx * 2, rx * 2);
  }
  return canvas;
}

function createNoiseTexture(
  size: number,
  seed: number,
  baseRgb: [number, number, number],
  variance: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const image = ctx.createImageData(size, size);
  const data = image.data;
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };

  for (let i = 0; i < data.length; i += 4) {
    const n = (rand() - 0.5) * 2 * variance;
    data[i] = Math.max(0, Math.min(255, baseRgb[0] + n));
    data[i + 1] = Math.max(0, Math.min(255, baseRgb[1] + n));
    data[i + 2] = Math.max(0, Math.min(255, baseRgb[2] + n));
    data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

async function runPipeline(
  tasks: PipelineTask[],
  onProgress: (progress: LoadProgress) => void,
  signal: AbortSignal,
): Promise<void> {
  const totalWeight = tasks.reduce((sum, task) => sum + task.weight, 0);
  let completedWeight = 0;
  const total = tasks.length;

  onProgress({
    percent: 0,
    completed: 0,
    total,
    label: tasks[0]?.label ?? 'Preparing',
    done: false,
  });
  await nextFrame();

  for (let i = 0; i < tasks.length; i += 1) {
    assertNotAborted(signal);
    const task = tasks[i];
    onProgress({
      percent: Math.round((completedWeight / totalWeight) * 100),
      completed: i,
      total,
      label: task.label,
      done: false,
    });
    await nextFrame();

    await task.run(signal);
    assertNotAborted(signal);

    completedWeight += task.weight;
    onProgress({
      percent: Math.round((completedWeight / totalWeight) * 100),
      completed: i + 1,
      total,
      label: i + 1 === total ? 'Ready' : tasks[i + 1].label,
      done: i + 1 === total,
    });
    await nextFrame();
  }
}

/**
 * Loading Screen 1: Real boot preloader.
 * Decodes the highland beacon backdrop, seamless citadel title screen painting,
 * display typography, offscreen mist/watchfire sprites, and saved chronicle status.
 */
export async function preloadMenuAssets(
  onProgress: (progress: LoadProgress) => void,
  signal: AbortSignal,
): Promise<MenuAssets> {
  let fogCanvas: HTMLCanvasElement | null = null;
  let glowCanvas: HTMLCanvasElement | null = null;
  let saveData = readMyrenthiaSave();

  const tasks: PipelineTask[] = [
    {
      label: 'Decoding highland beacon artwork',
      weight: 22,
      run: async (sig) => {
        await decodeImageAsset(bootBgUrl, sig);
      },
    },
    {
      label: 'Loading display typography',
      weight: 16,
      run: async () => {
        if (!document.fonts) return;
        await Promise.allSettled([
          document.fonts.load('700 48px "Cinzel"'),
          document.fonts.load('600 16px "DM Sans"'),
          document.fonts.ready,
        ]);
      },
    },
    {
      label: 'Decoding citadel title panorama',
      weight: 30,
      run: async (sig) => {
        await decodeImageAsset(menuBgUrl, sig);
      },
    },
    {
      label: 'Rendering atmospheric mist layers',
      weight: 14,
      run: async () => {
        fogCanvas = createFogSprite(640, 260, 1409);
      },
    },
    {
      label: 'Caching watchfire light sprites',
      weight: 10,
      run: async () => {
        glowCanvas = createSoftGlowSprite();
      },
    },
    {
      label: 'Checking saved chronicles',
      weight: 8,
      run: async () => {
        saveData = readMyrenthiaSave();
      },
    },
  ];

  await runPipeline(tasks, onProgress, signal);

  return {
    bootBgUrl,
    menuBgUrl,
    fogCanvas: fogCanvas ?? document.createElement('canvas'),
    glowCanvas: glowCanvas ?? document.createElement('canvas'),
    saveData,
  };
}

/**
 * Loading Screen 2: Extensible world asset preloader.
 * Register future gameplay sprites, tilesets, audio clips, and map chunks here
 * so every asset is decoded and GPU-ready before entering active gameplay.
 */
export async function preloadWorldAssets(
  mode: MyrenthiaLaunchMode,
  onProgress: (progress: LoadProgress) => void,
  signal: AbortSignal,
): Promise<WorldAssets> {
  let stoneGrain: HTMLCanvasElement | null = null;
  let fogVeil: HTMLCanvasElement | null = null;
  let soilNoise: HTMLCanvasElement | null = null;
  let audioReady = false;
  let saveData = readMyrenthiaSave();

  const tasks: PipelineTask[] = [
    {
      label: 'Decoding frontier outpost panorama',
      weight: 26,
      run: async (sig) => {
        await decodeImageAsset(worldLoadingBgUrl, sig);
      },
    },
    {
      label: 'Synthesizing stone surface grain',
      weight: 16,
      run: async () => {
        stoneGrain = createNoiseTexture(256, 3021, [94, 98, 102], 24);
      },
    },
    {
      label: 'Synthesizing terrain soil texture',
      weight: 16,
      run: async () => {
        soilNoise = createNoiseTexture(256, 8817, [68, 72, 60], 20);
      },
    },
    {
      label: 'Building drifting fog buffers',
      weight: 16,
      run: async () => {
        fogVeil = createFogSprite(768, 300, 7741);
      },
    },
    {
      label: 'Preparing ambient audio context',
      weight: 12,
      run: async () => {
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as {webkitAudioContext?: typeof AudioContext})
              .webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            audioReady = true;
            await Promise.race([
              ctx.close().catch(() => undefined),
              new Promise<void>((resolve) => window.setTimeout(resolve, 180)),
            ]);
          }
        } catch {
          audioReady = false;
        }
      },
    },
    {
      label: mode === 'new' ? 'Initializing new chronicle' : 'Restoring saved chronicle',
      weight: 14,
      run: async () => {
        if (mode === 'new' || !saveData) {
          saveData = createNewMyrenthiaSave();
        } else {
          saveData = touchMyrenthiaSave(saveData);
        }
      },
    },
  ];

  await runPipeline(tasks, onProgress, signal);

  return {
    mode,
    worldBgUrl: worldLoadingBgUrl,
    textures: {
      stoneGrain: stoneGrain ?? document.createElement('canvas'),
      fogVeil: fogVeil ?? document.createElement('canvas'),
      soilNoise: soilNoise ?? document.createElement('canvas'),
    },
    audioReady,
    saveData: saveData ?? createNewMyrenthiaSave(),
    loadedAssetCount: tasks.length,
  };
}

export {bootBgUrl, menuBgUrl, worldLoadingBgUrl};
