import {
  COMMANDO_SUBCLASS_STAGES,
  ENEMY_SPRITES,
  EnemySpriteId,
  EVOLUTION_STAGES,
  FERAL_SUBCLASS_STAGES,
  SNIPER_SUBCLASS_STAGES,
  TITAN_SUBCLASS_STAGES,
} from './evolution';

export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  dataUrl: string;
  aspectRatio: number;
}

export interface SpriteBundle {
  evolution: Map<number, ProcessedSprite>;
  subclassEvolution: Map<number, ProcessedSprite>;
  sniperEvolution: Map<number, ProcessedSprite>;
  feralEvolution: Map<number, ProcessedSprite>;
  titanEvolution: Map<number, ProcessedSprite>;
  evilEvolution: Map<number, ProcessedSprite>;
  enemies: Map<EnemySpriteId, ProcessedSprite>;
  evilEnemies: Map<EnemySpriteId, ProcessedSprite>;
}

/**
 * Strips solid exterior white OR solid exterior black backgrounds using
 * edge-connected flood fill. Handles sprites with white borders even when
 * corner (0,0) has aura glow (like Untitled123_175310 or Untitled121),
 * and preserves a 4px dark contour on black-backdrop sprites.
 */
function stripExteriorBackdropAndTrim(img: HTMLImageElement): ProcessedSprite {
  const maxDim = 420;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 256) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 256) * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { canvas: work, dataUrl: '', aspectRatio: 1 };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Inspect perimeter samples to distinguish already-transparent PNGs from solid white/black backdrops
  let whiteBorderSamples = 0;
  let blackBorderSamples = 0;
  let transpBorderSamples = 0;
  let totalPerimeterSamples = 0;

  const samplePx = (x: number, y: number) => {
    const p = (y * w + x) * 4;
    totalPerimeterSamples++;
    if (data[p + 3] < 200) {
      transpBorderSamples++;
      return;
    }
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    if (r > 235 && g > 235 && b > 235) whiteBorderSamples++;
    if (r < 22 && g < 22 && b < 22) blackBorderSamples++;
  };

  for (let x = 0; x < w; x += Math.max(1, Math.floor(w / 24))) {
    samplePx(x, 0);
    samplePx(x, h - 1);
  }
  for (let y = 0; y < h; y += Math.max(1, Math.floor(h / 24))) {
    samplePx(0, y);
    samplePx(w - 1, y);
  }

  // If the PNG already has an alpha-transparent exterior, never flood-fill into its interior/bottom colors
  const hasTransparentExterior =
    transpBorderSamples >= Math.max(8, totalPerimeterSamples * 0.12);
  const hasWhiteBackdrop =
    !hasTransparentExterior &&
    whiteBorderSamples >= Math.max(16, totalPerimeterSamples * 0.35);
  const hasBlackBackdrop =
    !hasTransparentExterior &&
    !hasWhiteBackdrop &&
    blackBorderSamples >= Math.max(16, totalPerimeterSamples * 0.35);

  if (hasWhiteBackdrop || hasBlackBackdrop) {
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const isBgPixel = (idx: number): boolean => {
      const p = idx * 4;
      const a = data[p + 3];
      if (a < 15) return true;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      if (hasWhiteBackdrop) {
        return r > 238 && g > 238 && b > 238;
      }
      return r < 22 && g < 22 && b < 22;
    };

    const trySeed = (x: number, y: number) => {
      const idx = y * w + x;
      if (!visited[idx] && isBgPixel(idx)) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      trySeed(x, 0);
      trySeed(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      trySeed(0, y);
      trySeed(w - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;

      if (x > 0 && !visited[idx - 1] && isBgPixel(idx - 1)) {
        visited[idx - 1] = 1;
        queue[tail++] = idx - 1;
      }
      if (x < w - 1 && !visited[idx + 1] && isBgPixel(idx + 1)) {
        visited[idx + 1] = 1;
        queue[tail++] = idx + 1;
      }
      if (y > 0 && !visited[idx - w] && isBgPixel(idx - w)) {
        visited[idx - w] = 1;
        queue[tail++] = idx - w;
      }
      if (y < h - 1 && !visited[idx + w] && isBgPixel(idx + w)) {
        visited[idx + w] = 1;
        queue[tail++] = idx + w;
      }
    }

    if (hasBlackBackdrop) {
      // Keep a 4px outline ring around colored pixels so black-background sprites keep their contour
      const keepOutline = new Uint8Array(w * h);
      const outlineDist = 4;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          if (visited[idx]) continue;
          const p = idx * 4;
          if (data[p] > 28 || data[p + 1] > 28 || data[p + 2] > 28) {
            const minOy = Math.max(0, y - outlineDist);
            const maxOy = Math.min(h - 1, y + outlineDist);
            const minOx = Math.max(0, x - outlineDist);
            const maxOx = Math.min(w - 1, x + outlineDist);
            for (let oy = minOy; oy <= maxOy; oy++) {
              for (let ox = minOx; ox <= maxOx; ox++) {
                if ((ox - x) * (ox - x) + (oy - y) * (oy - y) <= outlineDist * outlineDist) {
                  keepOutline[oy * w + ox] = 1;
                }
              }
            }
          }
        }
      }
      for (let i = 0; i < w * h; i++) {
        if (visited[i] && !keepOutline[i]) {
          data[i * 4 + 3] = 0;
        }
      }
    } else {
      for (let i = 0; i < w * h; i++) {
        if (visited[i]) {
          data[i * 4 + 3] = 0;
        }
      }

      // Soften 1px neutral near-white fringe next to transparent pixels without fading colored/pink edges
      for (let i = 0; i < w * h; i++) {
        if (visited[i]) continue;
        const p = i * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        if (r > 218 && g > 218 && b > 218 && maxC - minC < 22) {
          const x = i % w;
          const y = (i - x) / w;
          const touchesTransparent =
            (x > 0 && visited[i - 1]) ||
            (x < w - 1 && visited[i + 1]) ||
            (y > 0 && visited[i - w]) ||
            (y < h - 1 && visited[i + w]);
          if (touchesTransparent) {
            data[p + 3] = Math.round(data[p + 3] * 0.28);
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { canvas: work, dataUrl: work.toDataURL('image/png'), aspectRatio: 1 };
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const pad = 6;
  const outSize = 256;
  const out = document.createElement('canvas');
  out.width = outSize;
  out.height = outSize;
  const outCtx = out.getContext('2d');
  if (outCtx) {
    const drawScale = (outSize - pad * 2) / Math.max(cropW, cropH);
    const dw = cropW * drawScale;
    const dh = cropH * drawScale;
    const dx = (outSize - dw) / 2;
    const dy = outSize - pad - dh;
    outCtx.drawImage(work, minX, minY, cropW, cropH, dx, dy, dw, dh);
  }

  return {
    canvas: out,
    dataUrl: out.toDataURL('image/png'),
    aspectRatio: cropW / cropH,
  };
}

function loadSingleSprite(src: string): Promise<ProcessedSprite | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        resolve(stripExteriorBackdropAndTrim(img));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function createEvilSprite(source: ProcessedSprite): ProcessedSprite {
  const w = source.canvas.width;
  const h = source.canvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return source;
  }

  ctx.drawImage(source.canvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 20) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    if (r < 34 && g < 34 && b < 34) {
      data[i] = 16;
      data[i + 1] = 6;
      data[i + 2] = 18;
      continue;
    }

    if (r > 180 && g > 155 && b < 115) {
      data[i] = 255;
      data[i + 1] = 36;
      data[i + 2] = 48;
      continue;
    }

    if (r > 215 && g > 215 && b > 215) {
      data[i] = 255;
      data[i + 1] = 128;
      data[i + 2] = 140;
      continue;
    }

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const isWarm = r > b + 24;
    if (isWarm) {
      data[i] = Math.min(255, Math.round(lum * 0.88 + 38));
      data[i + 1] = Math.max(12, Math.round(lum * 0.22));
      data[i + 2] = Math.max(18, Math.round(lum * 0.34 + 14));
    } else {
      data[i] = Math.min(255, Math.round(lum * 0.55 + 48));
      data[i + 1] = Math.max(10, Math.round(lum * 0.2));
      data[i + 2] = Math.min(255, Math.round(lum * 0.65 + 44));
    }
  }

  ctx.putImageData(imgData, 0, 0);

  return {
    canvas: out,
    dataUrl: out.toDataURL('image/png'),
    aspectRatio: source.aspectRatio,
  };
}

export async function loadAllSprites(): Promise<SpriteBundle> {
  // Load each unique image path once so shared sprites decode instantly
  const uniquePaths = new Set<string>();
  for (const s of EVOLUTION_STAGES) uniquePaths.add(s.imagePath);
  for (const s of COMMANDO_SUBCLASS_STAGES) uniquePaths.add(s.imagePath);
  for (const s of SNIPER_SUBCLASS_STAGES) uniquePaths.add(s.imagePath);
  for (const s of FERAL_SUBCLASS_STAGES) uniquePaths.add(s.imagePath);
  for (const s of TITAN_SUBCLASS_STAGES) uniquePaths.add(s.imagePath);
  for (const e of ENEMY_SPRITES) uniquePaths.add(e.imagePath);

  const pathCache = new Map<string, ProcessedSprite>();
  await Promise.all(
    Array.from(uniquePaths).map(async (path) => {
      const sprite = await loadSingleSprite(path);
      if (sprite) pathCache.set(path, sprite);
    })
  );

  const evolution = new Map<number, ProcessedSprite>();
  const evilEvolution = new Map<number, ProcessedSprite>();
  for (const s of EVOLUTION_STAGES) {
    const sprite = pathCache.get(s.imagePath);
    if (sprite) {
      evolution.set(s.stage, sprite);
      evilEvolution.set(s.stage, createEvilSprite(sprite));
    }
  }

  const subclassEvolution = new Map<number, ProcessedSprite>();
  for (const s of COMMANDO_SUBCLASS_STAGES) {
    const sprite = pathCache.get(s.imagePath);
    if (sprite) subclassEvolution.set(s.stage, sprite);
  }

  const sniperEvolution = new Map<number, ProcessedSprite>();
  for (const s of SNIPER_SUBCLASS_STAGES) {
    const sprite = pathCache.get(s.imagePath);
    if (sprite) sniperEvolution.set(s.stage, sprite);
  }

  const feralEvolution = new Map<number, ProcessedSprite>();
  for (const s of FERAL_SUBCLASS_STAGES) {
    const sprite = pathCache.get(s.imagePath);
    if (sprite) feralEvolution.set(s.stage, sprite);
  }

  const titanEvolution = new Map<number, ProcessedSprite>();
  for (const s of TITAN_SUBCLASS_STAGES) {
    const sprite = pathCache.get(s.imagePath);
    if (sprite) titanEvolution.set(s.stage, sprite);
  }

  const enemies = new Map<EnemySpriteId, ProcessedSprite>();
  const evilEnemies = new Map<EnemySpriteId, ProcessedSprite>();
  for (const e of ENEMY_SPRITES) {
    const sprite = pathCache.get(e.imagePath);
    if (sprite) {
      enemies.set(e.id, sprite);
      evilEnemies.set(e.id, createEvilSprite(sprite));
    }
  }

  return {
    evolution,
    subclassEvolution,
    sniperEvolution,
    feralEvolution,
    titanEvolution,
    evilEvolution,
    enemies,
    evilEnemies,
  };
}
