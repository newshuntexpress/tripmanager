import { VALIDATION_BOUNDS } from '../types';

export const A4_WIDTH_PX = 1050;
export const A4_HEIGHT_PX = 1485; // Exact 210:297 A4 portrait ratio

export type ScanFilterPreset =
  | 'original'
  | 'lighten'
  | 'magic'
  | 'superclean'
  | 'grayscale'
  | 'bw'
  | 'bw2';

export type ScanQualityPreset = 'standard' | 'high' | 'hd';

export const SCAN_QUALITY_SPECS: Record<
  ScanQualityPreset,
  { label: string; width: number; height: number; maxQuality: number; minQuality: number }
> = {
  standard: { label: 'Standard', width: 790, height: 1117, maxQuality: 0.78, minQuality: 0.35 },
  high: { label: 'High', width: 1050, height: 1485, maxQuality: 0.88, minQuality: 0.42 },
  hd: { label: 'Ultra HD', width: 1240, height: 1754, maxQuality: 0.93, minQuality: 0.48 },
};

export interface Point2D {
  x: number; // Normalized 0..1 relative to image width
  y: number; // Normalized 0..1 relative to image height
}

export type QuadCorners = [Point2D, Point2D, Point2D, Point2D]; // TL, TR, BR, BL

export const FULL_CORNERS: QuadCorners = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

export const DEFAULT_INSET_CORNERS: QuadCorners = [
  { x: 0.04, y: 0.04 },
  { x: 0.96, y: 0.04 },
  { x: 0.96, y: 0.96 },
  { x: 0.04, y: 0.96 },
];

export interface ScanEnhanceOptions {
  filter: ScanFilterPreset;
  brightness: number; // -40 to +40
  contrast: number; // -20 to +60
  sharpness?: number; // 0 to 100
  removeShadows?: boolean;
  denoise?: boolean;
  quality?: ScanQualityPreset;
  rotationDeg?: 0 | 90 | 180 | 270;
}

export interface MarkupStroke {
  tool: 'whiteout' | 'highlight';
  size: number; // Normalized brush width (e.g., 0.025)
  points: Point2D[];
}

export interface FilterPreviewItem {
  id: ScanFilterPreset;
  dataUrl: string;
}

/**
 * Loads an image from File, Blob, or URL/DataURL.
 */
export function loadImageElement(source: File | Blob | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (typeof source !== 'string') {
        URL.revokeObjectURL(img.src);
      }
      resolve(img);
    };
    img.onerror = () => {
      if (typeof source !== 'string') {
        URL.revokeObjectURL(img.src);
      }
      reject(new Error('Could not decode image file.'));
    };
    if (typeof source === 'string') {
      img.src = source;
    } else {
      img.src = URL.createObjectURL(source);
    }
  });
}

/**
 * Prepares a working DataURL rotated upright if needed for interactive corner cropping.
 * Uses up to 2200px resolution to preserve fine receipt text before perspective warp.
 */
export async function prepareRawScanImage(
  source: File | Blob | string,
  rotationDeg: 0 | 90 | 180 | 270 = 0,
  autoPortrait = true
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadImageElement(source);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const effectiveRotation: 0 | 90 | 180 | 270 =
    autoPortrait && rotationDeg === 0 && srcW > srcH * 1.08 ? 90 : rotationDeg;

  const isRotatedQuarter = effectiveRotation === 90 || effectiveRotation === 270;
  const targetMax = 2200;
  const rawW = isRotatedQuarter ? srcH : srcW;
  const rawH = isRotatedQuarter ? srcW : srcH;
  const scale = Math.min(1, targetMax / Math.max(rawW, rawH));

  const outW = Math.max(1, Math.round(rawW * scale));
  const outH = Math.max(1, Math.round(rawH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser canvas rendering is unavailable.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((effectiveRotation * Math.PI) / 180);
  const drawW = Math.round(srcW * scale);
  const drawH = Math.round(srcH * scale);
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.94),
    width: outW,
    height: outH,
  };
}

/**
 * Improved CamScanner outer document quad estimator.
 * Looks for perimeter paper-to-background luminance jumps while avoiding text interiors.
 */
export async function detectDocumentCorners(sourceUrl: string): Promise<QuadCorners> {
  try {
    const img = await loadImageElement(sourceUrl);
    const sampleW = 180;
    const sampleH = Math.max(90, Math.round((img.height / img.width) * sampleW));
    const canvas = document.createElement('canvas');
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return DEFAULT_INSET_CORNERS;

    ctx.drawImage(img, 0, 0, sampleW, sampleH);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

    const lumAt = (x: number, y: number) => {
      const cx = Math.min(sampleW - 1, Math.max(0, x));
      const cy = Math.min(sampleH - 1, Math.max(0, y));
      const idx = (cy * sampleW + cx) * 4;
      return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    };

    const edgeScore = (x: number, y: number, inwardDx: number, inwardDy: number) => {
      if (x <= 2 || y <= 2 || x >= sampleW - 3 || y >= sampleH - 3) return 0;
      const gx = lumAt(x + 2, y) - lumAt(x - 2, y);
      const gy = lumAt(x, y + 2) - lumAt(x, y - 2);
      const grad = Math.abs(gx) + Math.abs(gy);
      // Prefer paper boundary where inward pixel is brighter than outward pixel
      const inLum = lumAt(x + inwardDx * 4, y + inwardDy * 4);
      const outLum = lumAt(x - inwardDx * 4, y - inwardDy * 4);
      const paperBonus = inLum > outLum + 12 ? (inLum - outLum) * 0.45 : 0;
      return grad + paperBonus;
    };

    const marginX = Math.round(sampleW * 0.36);
    const marginY = Math.round(sampleH * 0.36);

    const findBestInQuadrant = (
      xStart: number,
      xEnd: number,
      yStart: number,
      yEnd: number,
      inwardDx: number,
      inwardDy: number,
      fallback: Point2D
    ): Point2D => {
      let bestScore = 52;
      let bestX = fallback.x * sampleW;
      let bestY = fallback.y * sampleH;
      for (let y = yStart; y < yEnd; y += 2) {
        for (let x = xStart; x < xEnd; x += 2) {
          const s = edgeScore(x, y, inwardDx, inwardDy);
          if (s > bestScore) {
            bestScore = s;
            bestX = x;
            bestY = y;
          }
        }
      }
      return {
        x: Math.min(0.97, Math.max(0.03, bestX / sampleW)),
        y: Math.min(0.97, Math.max(0.03, bestY / sampleH)),
      };
    };

    const tl = findBestInQuadrant(3, marginX, 3, marginY, 1, 1, { x: 0.04, y: 0.04 });
    const tr = findBestInQuadrant(sampleW - marginX, sampleW - 3, 3, marginY, -1, 1, {
      x: 0.96,
      y: 0.04,
    });
    const br = findBestInQuadrant(
      sampleW - marginX,
      sampleW - 3,
      sampleH - marginY,
      sampleH - 3,
      -1,
      -1,
      { x: 0.96, y: 0.96 }
    );
    const bl = findBestInQuadrant(3, marginX, sampleH - marginY, sampleH - 3, 1, -1, {
      x: 0.04,
      y: 0.96,
    });

    const widthOk = tr.x - tl.x > 0.38 && br.x - bl.x > 0.38;
    const heightOk = bl.y - tl.y > 0.38 && br.y - tr.y > 0.38;
    if (!widthOk || !heightOk) {
      return DEFAULT_INSET_CORNERS;
    }

    return [tl, tr, br, bl];
  } catch {
    return DEFAULT_INSET_CORNERS;
  }
}

/**
 * Solves a 3x3 planar homography mapping destination coordinates -> source coordinates.
 */
function solveHomography(
  dstPts: [Point2D, Point2D, Point2D, Point2D],
  srcPts: [Point2D, Point2D, Point2D, Point2D]
): number[] {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const x = dstPts[i].x;
    const y = dstPts[i].y;
    const u = srcPts[i].x;
    const v = srcPts[i].y;
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  const n = 8;
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[maxRow][col])) {
        maxRow = row;
      }
    }
    [A[col], A[maxRow]] = [A[maxRow], A[col]];
    [b[col], b[maxRow]] = [b[maxRow], b[col]];

    const pivot = A[col][col] || 1e-10;
    for (let row = col + 1; row < n; row++) {
      const factor = A[row][col] / pivot;
      for (let k = col; k < n; k++) {
        A[row][k] -= factor * A[col][k];
      }
      b[row] -= factor * b[col];
    }
  }

  const h = new Array<number>(9).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i];
    for (let j = i + 1; j < n; j++) {
      sum -= A[i][j] * h[j];
    }
    h[i] = sum / (A[i][i] || 1e-10);
  }
  h[8] = 1;
  return h;
}

const clampByte = (v: number): number => (v < 0 ? 0 : v > 255 ? 255 : v);

/**
 * Estimates smooth local paper background illumination (for removing camera shadows,
 * yellow light tint, and uneven vignette lighting without washing out ink).
 */
function estimateBackgroundGrid(
  rBuf: Uint8Array,
  gBuf: Uint8Array,
  bBuf: Uint8Array,
  width: number,
  height: number,
  gridW: number,
  gridH: number
): { bgR: Float32Array; bgG: Float32Array; bgB: Float32Array } {
  const count = gridW * gridH;
  const maxR = new Float32Array(count);
  const maxG = new Float32Array(count);
  const maxB = new Float32Array(count);

  const cellW = width / gridW;
  const cellH = height / gridH;

  // Sample local 85th-percentile-like brightest paper value per cell
  for (let gy = 0; gy < gridH; gy++) {
    const yStart = Math.floor(gy * cellH);
    const yEnd = Math.min(height, Math.ceil((gy + 1) * cellH));
    for (let gx = 0; gx < gridW; gx++) {
      const xStart = Math.floor(gx * cellW);
      const xEnd = Math.min(width, Math.ceil((gx + 1) * cellW));
      let bestLum = -1;
      let br = 220;
      let bg = 220;
      let bb = 220;

      const stepX = Math.max(1, Math.floor((xEnd - xStart) / 4));
      const stepY = Math.max(1, Math.floor((yEnd - yStart) / 4));
      for (let y = yStart; y < yEnd; y += stepY) {
        const rowOffset = y * width;
        for (let x = xStart; x < xEnd; x += stepX) {
          const idx = rowOffset + x;
          const r = rBuf[idx];
          const g = gBuf[idx];
          const b = bBuf[idx];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > bestLum) {
            bestLum = lum;
            br = r;
            bg = g;
            bb = b;
          }
        }
      }
      const gIdx = gy * gridW + gx;
      maxR[gIdx] = br;
      maxG[gIdx] = bg;
      maxB[gIdx] = bb;
    }
  }

  // Morphological dilation (5x5 max) so dark ink blobs never pull down background map
  const dilR = new Float32Array(count);
  const dilG = new Float32Array(count);
  const dilB = new Float32Array(count);

  for (let gy = 0; gy < gridH; gy++) {
    for (let gx = 0; gx < gridW; gx++) {
      let bestLum = -1;
      let mr = 230;
      let mg = 230;
      let mb = 230;
      for (let dy = -2; dy <= 2; dy++) {
        const ny = Math.min(gridH - 1, Math.max(0, gy + dy));
        for (let dx = -2; dx <= 2; dx++) {
          const nx = Math.min(gridW - 1, Math.max(0, gx + dx));
          const nIdx = ny * gridW + nx;
          const lum = 0.299 * maxR[nIdx] + 0.587 * maxG[nIdx] + 0.114 * maxB[nIdx];
          if (lum > bestLum) {
            bestLum = lum;
            mr = maxR[nIdx];
            mg = maxG[nIdx];
            mb = maxB[nIdx];
          }
        }
      }
      const idx = gy * gridW + gx;
      dilR[idx] = mr;
      dilG[idx] = mg;
      dilB[idx] = mb;
    }
  }

  // Two passes of 3x3 smoothing for seamless gradients without banding
  let curR = dilR;
  let curG = dilG;
  let curB = dilB;
  for (let pass = 0; pass < 2; pass++) {
    const nextR = new Float32Array(count);
    const nextG = new Float32Array(count);
    const nextB = new Float32Array(count);
    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        let sr = 0;
        let sg = 0;
        let sb = 0;
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = Math.min(gridH - 1, Math.max(0, gy + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const nx = Math.min(gridW - 1, Math.max(0, gx + dx));
            const nIdx = ny * gridW + nx;
            sr += curR[nIdx];
            sg += curG[nIdx];
            sb += curB[nIdx];
            n++;
          }
        }
        const idx = gy * gridW + gx;
        nextR[idx] = sr / n;
        nextG[idx] = sg / n;
        nextB[idx] = sb / n;
      }
    }
    curR = nextR;
    curG = nextG;
    curB = nextB;
  }

  return { bgR: curR, bgG: curG, bgB: curB };
}

/**
 * Core CamScanner pixel enhancement pipeline operating on warped RGB buffers.
 */
function runDocumentEnhancementPipeline(
  rBuf: Uint8Array,
  gBuf: Uint8Array,
  bBuf: Uint8Array,
  width: number,
  height: number,
  options: ScanEnhanceOptions
): ImageData {
  const totalPixels = width * height;
  const shouldRemoveShadows =
    options.removeShadows !== undefined
      ? options.removeShadows
      : options.filter !== 'original';
  const sharpness = Math.min(100, Math.max(0, options.sharpness ?? 48));
  const shouldDenoise = options.denoise !== false;
  const contrastFactor =
    (259 * (options.contrast + 255)) / (255 * (259 - options.contrast));
  const brightOffset = options.brightness;

  // Step A: Illumination & shadow removal
  let bgR: Float32Array | null = null;
  let bgG: Float32Array | null = null;
  let bgB: Float32Array | null = null;
  const gridW = Math.max(24, Math.min(64, Math.round(width / 18)));
  const gridH = Math.max(32, Math.min(90, Math.round(height / 18)));

  if (shouldRemoveShadows) {
    const bg = estimateBackgroundGrid(rBuf, gBuf, bBuf, width, height, gridW, gridH);
    bgR = bg.bgR;
    bgG = bg.bgG;
    bgB = bg.bgB;
  }

  const workR = new Uint8Array(totalPixels);
  const workG = new Uint8Array(totalPixels);
  const workB = new Uint8Array(totalPixels);

  const shadowBlend =
    options.filter === 'superclean'
      ? 1.0
      : options.filter === 'magic' || options.filter === 'bw' || options.filter === 'bw2'
        ? 0.92
        : options.filter === 'grayscale'
          ? 0.88
          : options.filter === 'lighten'
            ? 0.6
            : 0.45;

  for (let y = 0; y < height; y++) {
    const gyF = ((y + 0.5) / height) * gridH - 0.5;
    const gy0 = Math.max(0, Math.min(gridH - 1, Math.floor(gyF)));
    const gy1 = Math.min(gridH - 1, gy0 + 1);
    const fy = Math.max(0, Math.min(1, gyF - gy0));

    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      let r = rBuf[idx];
      let g = gBuf[idx];
      let b = bBuf[idx];

      if (shouldRemoveShadows && bgR && bgG && bgB) {
        const gxF = ((x + 0.5) / width) * gridW - 0.5;
        const gx0 = Math.max(0, Math.min(gridW - 1, Math.floor(gxF)));
        const gx1 = Math.min(gridW - 1, gx0 + 1);
        const fx = Math.max(0, Math.min(1, gxF - gx0));

        const g00 = gy0 * gridW + gx0;
        const g10 = gy0 * gridW + gx1;
        const g01 = gy1 * gridW + gx0;
        const g11 = gy1 * gridW + gx1;

        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;

        const localBgR = Math.max(
          48,
          bgR[g00] * w00 + bgR[g10] * w10 + bgR[g01] * w01 + bgR[g11] * w11
        );
        const localBgG = Math.max(
          48,
          bgG[g00] * w00 + bgG[g10] * w10 + bgG[g01] * w01 + bgG[g11] * w11
        );
        const localBgB = Math.max(
          48,
          bgB[g00] * w00 + bgB[g10] * w10 + bgB[g01] * w01 + bgB[g11] * w11
        );

        const normR = Math.min(255, (r / localBgR) * 255);
        const normG = Math.min(255, (g / localBgG) * 255);
        const normB = Math.min(255, (b / localBgB) * 255);

        r = r + (normR - r) * shadowBlend;
        g = g + (normG - g) * shadowBlend;
        b = b + (normB - b) * shadowBlend;
      }

      workR[idx] = clampByte(r);
      workG[idx] = clampByte(g);
      workB[idx] = clampByte(b);
    }
  }

  // Step B: Unsharp masking + optional noise gating for razor-sharp readable text
  const sharpAmount = (sharpness / 100) * 1.35;
  const outImage = new ImageData(width, height);
  const dstData = outImage.data;

  for (let y = 0; y < height; y++) {
    const ym1 = y > 0 ? y - 1 : 0;
    const yp1 = y < height - 1 ? y + 1 : height - 1;

    for (let x = 0; x < width; x++) {
      const xm1 = x > 0 ? x - 1 : 0;
      const xp1 = x < width - 1 ? x + 1 : width - 1;
      const idx = y * width + x;

      let r = workR[idx];
      let g = workG[idx];
      let b = workB[idx];

      if (sharpAmount > 0.02) {
        const up = ym1 * width + x;
        const dn = yp1 * width + x;
        const lt = y * width + xm1;
        const rt = y * width + xp1;

        const avgR = (workR[up] + workR[dn] + workR[lt] + workR[rt]) * 0.25;
        const avgG = (workG[up] + workG[dn] + workG[lt] + workG[rt]) * 0.25;
        const avgB = (workB[up] + workB[dn] + workB[lt] + workB[rt]) * 0.25;

        const diffR = r - avgR;
        const diffG = g - avgG;
        const diffB = b - avgB;
        const edgeMag = Math.abs(diffR) + Math.abs(diffG) + Math.abs(diffB);

        if (!shouldDenoise || edgeMag > 14) {
          r = clampByte(r + diffR * sharpAmount);
          g = clampByte(g + diffG * sharpAmount);
          b = clampByte(b + diffB * sharpAmount);
        } else if (shouldDenoise && edgeMag < 9) {
          // Smooth tiny paper grain on flat white background
          r = clampByte(r * 0.55 + avgR * 0.45);
          g = clampByte(g * 0.55 + avgG * 0.45);
          b = clampByte(b * 0.55 + avgB * 0.45);
        }
      }

      // Apply user brightness & contrast
      r = clampByte(contrastFactor * (r - 128) + 128 + brightOffset);
      g = clampByte(contrastFactor * (g - 128) + 128 + brightOffset);
      b = clampByte(contrastFactor * (b - 128) + 128 + brightOffset);

      // Step C: Apply CamScanner filter mode
      if (options.filter === 'magic') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 186) {
          const boost = Math.min(1, (lum - 186) / 48);
          r = r + (255 - r) * boost * 0.94;
          g = g + (255 - g) * boost * 0.94;
          b = b + (255 - b) * boost * 0.94;
        } else {
          // Deepen ink & boost color separation for blue/red company stamps
          const avg = (r + g + b) / 3;
          r = clampByte(avg + (r - avg) * 1.24);
          g = clampByte(avg + (g - avg) * 1.24);
          b = clampByte(avg + (b - avg) * 1.24);
          r = clampByte((r - 128) * 1.22 + 116);
          g = clampByte((g - 128) * 1.22 + 116);
          b = clampByte((b - 128) * 1.22 + 116);
        }
      } else if (options.filter === 'superclean') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 188) {
          // Pure crisp paper white
          r = 255;
          g = 255;
          b = 255;
        } else if (lum > 152) {
          const t = (lum - 152) / 36;
          r = r + (255 - r) * t * 0.85;
          g = g + (255 - g) * t * 0.85;
          b = b + (255 - b) * t * 0.85;
        } else {
          // Crisp jet-dark ink while preserving red/blue stamps
          const avg = (r + g + b) / 3;
          r = clampByte(avg + (r - avg) * 1.32);
          g = clampByte(avg + (g - avg) * 1.32);
          b = clampByte(avg + (b - avg) * 1.32);
          r = clampByte(r * 0.78);
          g = clampByte(g * 0.78);
          b = clampByte(b * 0.78);
        }
      } else if (options.filter === 'bw') {
        // Adaptive crisp B&W with smooth anti-aliased edges
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const val =
          lum >= 184 ? 255 : lum <= 136 ? 12 : clampByte(((lum - 136) / 48) * 243 + 12);
        r = val;
        g = val;
        b = val;
      } else if (options.filter === 'bw2') {
        // High-contrast photocopy B&W (great for faint carbon copies / thermal slips)
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const val =
          lum >= 198 ? 255 : lum <= 162 ? 6 : clampByte(((lum - 162) / 36) * 249 + 6);
        r = val;
        g = val;
        b = val;
      } else if (options.filter === 'grayscale') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const cleanLum = lum > 194 ? 255 : clampByte((lum - 128) * 1.24 + 132);
        r = cleanLum;
        g = cleanLum;
        b = cleanLum;
      } else if (options.filter === 'lighten') {
        r = clampByte(r * 1.08 + 14);
        g = clampByte(g * 1.08 + 14);
        b = clampByte(b * 1.08 + 14);
      }

      const outIdx = idx * 4;
      dstData[outIdx] = clampByte(r);
      dstData[outIdx + 1] = clampByte(g);
      dstData[outIdx + 2] = clampByte(b);
      dstData[outIdx + 3] = 255;
    }
  }

  return outImage;
}

/**
 * Performs planar perspective warp from source image into RGB buffers.
 */
function warpQuadToBuffers(
  srcData: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  corners: QuadCorners,
  outW: number,
  outH: number
): { rBuf: Uint8Array; gBuf: Uint8Array; bBuf: Uint8Array } {
  const srcPts: [Point2D, Point2D, Point2D, Point2D] = [
    { x: corners[0].x * (srcW - 1), y: corners[0].y * (srcH - 1) },
    { x: corners[1].x * (srcW - 1), y: corners[1].y * (srcH - 1) },
    { x: corners[2].x * (srcW - 1), y: corners[2].y * (srcH - 1) },
    { x: corners[3].x * (srcW - 1), y: corners[3].y * (srcH - 1) },
  ];

  const dstPts: [Point2D, Point2D, Point2D, Point2D] = [
    { x: 0, y: 0 },
    { x: outW - 1, y: 0 },
    { x: outW - 1, y: outH - 1 },
    { x: 0, y: outH - 1 },
  ];

  const H = solveHomography(dstPts, srcPts);
  const total = outW * outH;
  const rBuf = new Uint8Array(total);
  const gBuf = new Uint8Array(total);
  const bBuf = new Uint8Array(total);

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const idx = y * outW + x;
      const denom = H[6] * x + H[7] * y + H[8];
      if (Math.abs(denom) < 1e-6) {
        rBuf[idx] = 255;
        gBuf[idx] = 255;
        bBuf[idx] = 255;
        continue;
      }

      const sx = (H[0] * x + H[1] * y + H[2]) / denom;
      const sy = (H[3] * x + H[4] * y + H[5]) / denom;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);

      if (
        !Number.isFinite(x0) ||
        !Number.isFinite(y0) ||
        x0 < 0 ||
        y0 < 0 ||
        x0 >= srcW - 1 ||
        y0 >= srcH - 1
      ) {
        rBuf[idx] = 255;
        gBuf[idx] = 255;
        bBuf[idx] = 255;
        continue;
      }

      const fx = sx - x0;
      const fy = sy - y0;
      const idx00 = (y0 * srcW + x0) * 4;
      const idx10 = idx00 + 4;
      const idx01 = idx00 + srcW * 4;
      const idx11 = idx01 + 4;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      rBuf[idx] = Math.round(
        srcData[idx00] * w00 +
          srcData[idx10] * w10 +
          srcData[idx01] * w01 +
          srcData[idx11] * w11
      );
      gBuf[idx] = Math.round(
        srcData[idx00 + 1] * w00 +
          srcData[idx10 + 1] * w10 +
          srcData[idx01 + 1] * w01 +
          srcData[idx11 + 1] * w11
      );
      bBuf[idx] = Math.round(
        srcData[idx00 + 2] * w00 +
          srcData[idx10 + 2] * w10 +
          srcData[idx01 + 2] * w01 +
          srcData[idx11 + 2] * w11
      );
    }
  }

  return { rBuf, gBuf, bBuf };
}

/**
 * Generates fast live thumbnail previews of all 7 CamScanner filter modes
 * from the user's cropped document quad.
 */
export async function generateFilterThumbnails(
  sourceUrl: string,
  corners: QuadCorners
): Promise<FilterPreviewItem[]> {
  const thumbW = 92;
  const thumbH = 130;
  const img = await loadImageElement(sourceUrl);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) return [];
  srcCtx.drawImage(img, 0, 0, srcW, srcH);
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;

  const { rBuf, gBuf, bBuf } = warpQuadToBuffers(srcData, srcW, srcH, corners, thumbW, thumbH);

  const presets: ScanFilterPreset[] = [
    'original',
    'lighten',
    'magic',
    'superclean',
    'grayscale',
    'bw',
    'bw2',
  ];

  const canvas = document.createElement('canvas');
  canvas.width = thumbW;
  canvas.height = thumbH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  return presets.map((preset) => {
    const imgData = runDocumentEnhancementPipeline(rBuf, gBuf, bBuf, thumbW, thumbH, {
      filter: preset,
      brightness: preset === 'original' ? 0 : 4,
      contrast: preset === 'original' ? 0 : 12,
      sharpness: preset === 'original' ? 0 : 45,
      removeShadows: preset !== 'original',
      denoise: true,
    });
    ctx.putImageData(imgData, 0, 0);
    return {
      id: preset,
      dataUrl: canvas.toDataURL('image/jpeg', 0.78),
    };
  });
}

/**
 * Applies CamScanner perspective dewarp onto A4 Portrait,
 * shadow removal, unsharp text sharpening, document filter, and Firestore-safe JPEG compression.
 */
export async function warpAndEnhanceScan(
  sourceUrl: string,
  corners: QuadCorners,
  options: ScanEnhanceOptions
): Promise<{ dataUrl: string; byteEstimate: number; width: number; height: number }> {
  const qualityPreset: ScanQualityPreset = options.quality || 'high';
  const spec = SCAN_QUALITY_SPECS[qualityPreset];
  const outW = spec.width;
  const outH = spec.height;

  const img = await loadImageElement(sourceUrl);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) throw new Error('Browser canvas unavailable.');
  srcCtx.drawImage(img, 0, 0, srcW, srcH);
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;

  const { rBuf, gBuf, bBuf } = warpQuadToBuffers(srcData, srcW, srcH, corners, outW, outH);
  const outImage = runDocumentEnhancementPipeline(rBuf, gBuf, bBuf, outW, outH, options);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('Browser canvas unavailable.');
  outCtx.putImageData(outImage, 0, 0);

  let jpegQuality = spec.maxQuality;
  let dataUrl = outCanvas.toDataURL('image/jpeg', jpegQuality);

  while (
    dataUrl.length > VALIDATION_BOUNDS.imageDataUrlMaxLength - 18000 &&
    jpegQuality > spec.minQuality
  ) {
    jpegQuality -= 0.08;
    dataUrl = outCanvas.toDataURL('image/jpeg', jpegQuality);
  }

  let finalW = outW;
  let finalH = outH;
  if (dataUrl.length > VALIDATION_BOUNDS.imageDataUrlMaxLength) {
    const downScale = 0.8;
    finalW = Math.round(outW * downScale);
    finalH = Math.round(outH * downScale);
    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = finalW;
    smallCanvas.height = finalH;
    const smallCtx = smallCanvas.getContext('2d');
    if (smallCtx) {
      smallCtx.drawImage(outCanvas, 0, 0, finalW, finalH);
      dataUrl = smallCanvas.toDataURL('image/jpeg', 0.72);
    }
  }

  return {
    dataUrl,
    byteEstimate: Math.round((dataUrl.length * 3) / 4),
    width: finalW,
    height: finalH,
  };
}

/**
 * Renders CamScanner whiteout/eraser or highlighter strokes onto an enhanced scan DataURL.
 */
export async function applyMarkupToScan(
  baseDataUrl: string,
  strokes: MarkupStroke[],
  qualityPreset: ScanQualityPreset = 'high'
): Promise<{ dataUrl: string; byteEstimate: number }> {
  if (!strokes.length) {
    return {
      dataUrl: baseDataUrl,
      byteEstimate: Math.round((baseDataUrl.length * 3) / 4),
    };
  }

  const img = await loadImageElement(baseDataUrl);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser canvas unavailable.');

  ctx.drawImage(img, 0, 0, width, height);

  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(4, stroke.size * width);
    if (stroke.tool === 'whiteout') {
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.globalCompositeOperation = 'source-over';
    } else {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.36)';
      ctx.fillStyle = 'rgba(250, 204, 21, 0.36)';
      ctx.globalCompositeOperation = 'multiply';
    }

    ctx.beginPath();
    const first = stroke.points[0];
    ctx.moveTo(first.x * width, first.y * height);
    if (stroke.points.length === 1) {
      ctx.lineTo(first.x * width + 0.5, first.y * height + 0.5);
    } else {
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * width, stroke.points[i].y * height);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  const spec = SCAN_QUALITY_SPECS[qualityPreset];
  let q = spec.maxQuality;
  let dataUrl = canvas.toDataURL('image/jpeg', q);
  while (dataUrl.length > VALIDATION_BOUNDS.imageDataUrlMaxLength - 12000 && q > 0.4) {
    q -= 0.08;
    dataUrl = canvas.toDataURL('image/jpeg', q);
  }

  return {
    dataUrl,
    byteEstimate: Math.round((dataUrl.length * 3) / 4),
  };
}

/**
 * Stitches two scanned pages/sides (e.g., Front & Back of a Waybill/ID or 2 slips)
 * vertically onto a single clean white A4 Portrait document.
 */
export async function stitchTwoScansToA4(
  topDataUrl: string,
  bottomDataUrl: string,
  qualityPreset: ScanQualityPreset = 'high'
): Promise<{ dataUrl: string; byteEstimate: number }> {
  const [topImg, bottomImg] = await Promise.all([
    loadImageElement(topDataUrl),
    loadImageElement(bottomDataUrl),
  ]);

  const spec = SCAN_QUALITY_SPECS[qualityPreset];
  const outW = spec.width;
  const outH = spec.height;
  const pad = Math.round(outW * 0.045);
  const gap = Math.round(outH * 0.025);
  const slotW = outW - pad * 2;
  const slotH = Math.floor((outH - pad * 2 - gap) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser canvas unavailable.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);

  const drawContained = (img: HTMLImageElement, slotTop: number) => {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const scale = Math.min(slotW / iw, slotH / ih);
    const dw = Math.round(iw * scale);
    const dh = Math.round(ih * scale);
    const dx = Math.round((outW - dw) / 2);
    const dy = Math.round(slotTop + (slotH - dh) / 2);
    ctx.drawImage(img, dx, dy, dw, dh);
  };

  drawContained(topImg, pad);

  // Subtle dashed cut/fold separator line between Page 1 and Page 2
  const sepY = Math.round(pad + slotH + gap / 2);
  ctx.save();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(pad, sepY);
  ctx.lineTo(outW - pad, sepY);
  ctx.stroke();
  ctx.restore();

  drawContained(bottomImg, pad + slotH + gap);

  let q = spec.maxQuality;
  let dataUrl = canvas.toDataURL('image/jpeg', q);
  while (dataUrl.length > VALIDATION_BOUNDS.imageDataUrlMaxLength - 15000 && q > 0.38) {
    q -= 0.08;
    dataUrl = canvas.toDataURL('image/jpeg', q);
  }

  return {
    dataUrl,
    byteEstimate: Math.round((dataUrl.length * 3) / 4),
  };
}

/**
 * Convenience wrapper for single-step A4 portrait auto-fit processing.
 */
export async function processDocumentScan(
  source: File | Blob | string,
  enhanceContrast = true,
  rotationDeg: 0 | 90 | 180 | 270 = 0,
  autoPortrait = true
): Promise<{ dataUrl: string; byteEstimate: number }> {
  const prepared = await prepareRawScanImage(source, rotationDeg, autoPortrait);
  return warpAndEnhanceScan(prepared.dataUrl, FULL_CORNERS, {
    filter: enhanceContrast ? 'magic' : 'original',
    brightness: 0,
    contrast: enhanceContrast ? 10 : 0,
    sharpness: enhanceContrast ? 48 : 0,
    removeShadows: enhanceContrast,
    denoise: enhanceContrast,
    quality: 'high',
  });
}

/**
 * Compresses user-uploaded fleet banner or avatar images cleanly under Firestore byte limits.
 */
export async function compressProfileImage(
  source: File | Blob | string,
  maxWidth: number,
  maxHeight: number,
  maxDataUrlLength: number
): Promise<string> {
  const img = await loadImageElement(source);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
  let outW = Math.max(1, Math.round(srcW * scale));
  let outH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser canvas unavailable.');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, 0, 0, outW, outH);

  let quality = 0.85;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);

  while (dataUrl.length > maxDataUrlLength - 8000 && quality > 0.35) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  while (dataUrl.length > maxDataUrlLength && outW > 120 && outH > 120) {
    outW = Math.round(outW * 0.78);
    outH = Math.round(outH * 0.78);
    canvas.width = outW;
    canvas.height = outH;
    const retryCtx = canvas.getContext('2d');
    if (!retryCtx) break;
    retryCtx.drawImage(img, 0, 0, outW, outH);
    dataUrl = canvas.toDataURL('image/jpeg', 0.68);
  }

  if (dataUrl.length > maxDataUrlLength) {
    throw new Error('Selected image is too large. Please choose a smaller photo.');
  }

  return dataUrl;
}

/**
 * Prepares a user-uploaded scrolling truck image or animated GIF for the header road.
 * Preserves GIF animation as-is when within size bounds, and preserves transparency for PNG/WebP.
 */
export async function prepareScrollingTruckImage(
  file: File,
  maxDataUrlLength: number
): Promise<string> {
  if (file.type === 'image/gif') {
    const rawDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read GIF file.'));
      reader.readAsDataURL(file);
    });
    if (rawDataUrl.length > maxDataUrlLength) {
      throw new Error(
        'Animated GIF is too large (max ~300 KB). Please choose a smaller GIF or PNG/WebP image.'
      );
    }
    return rawDataUrl;
  }

  const img = await loadImageElement(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const scale = Math.min(1, 360 / srcW, 140 / srcH);
  let outW = Math.max(1, Math.round(srcW * scale));
  let outH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser canvas unavailable.');

  ctx.clearRect(0, 0, outW, outH);
  ctx.drawImage(img, 0, 0, outW, outH);

  let quality = 0.88;
  let dataUrl = canvas.toDataURL('image/webp', quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/png');
  }

  while (dataUrl.length > maxDataUrlLength - 8000 && quality > 0.35) {
    quality -= 0.12;
    const candidate = canvas.toDataURL('image/webp', quality);
    if (!candidate.startsWith('data:image/webp')) break;
    dataUrl = candidate;
  }

  while (dataUrl.length > maxDataUrlLength && outW > 80 && outH > 40) {
    outW = Math.round(outW * 0.78);
    outH = Math.round(outH * 0.78);
    canvas.width = outW;
    canvas.height = outH;
    const retryCtx = canvas.getContext('2d');
    if (!retryCtx) break;
    retryCtx.clearRect(0, 0, outW, outH);
    retryCtx.drawImage(img, 0, 0, outW, outH);
    const candidate = canvas.toDataURL('image/webp', 0.72);
    dataUrl = candidate.startsWith('data:image/webp')
      ? candidate
      : canvas.toDataURL('image/png');
  }

  if (dataUrl.length > maxDataUrlLength) {
    throw new Error('Selected truck image is too large. Please choose a smaller image.');
  }

  return dataUrl;
}
