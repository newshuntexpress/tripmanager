import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { VALIDATION_BOUNDS } from '../types';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfThumbEntry {
  dataUrl: string;
  numPages: number;
}

const pdfPreviewCache = new Map<string, PdfThumbEntry>();

export function isPdfDataUrl(dataUrl?: string | null): boolean {
  return Boolean(dataUrl && dataUrl.startsWith('data:application/pdf'));
}

export function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

export function getAttachmentMimeType(
  dataUrl?: string | null
): 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf' {
  if (!dataUrl) return 'image/jpeg';
  if (dataUrl.startsWith('data:application/pdf')) return 'application/pdf';
  if (dataUrl.startsWith('data:image/png')) return 'image/png';
  if (dataUrl.startsWith('data:image/webp')) return 'image/webp';
  return 'image/jpeg';
}

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read file contents.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function cacheKeyFor(dataUrl: string, pageNumber: number, maxWidth: number): string {
  const head = dataUrl.slice(0, 64);
  const tail = dataUrl.slice(-32);
  return `${dataUrl.length}:${pageNumber}:${maxWidth}:${head}:${tail}`;
}

export async function renderPdfPageToImage(
  source: string | ArrayBuffer | Uint8Array,
  options?: { pageNumber?: number; maxWidth?: number; quality?: number }
): Promise<PdfThumbEntry> {
  const pageNumber = options?.pageNumber ?? 1;
  const maxWidth = options?.maxWidth ?? 1100;
  const quality = options?.quality ?? 0.9;

  if (typeof source === 'string') {
    const key = cacheKeyFor(source, pageNumber, maxWidth);
    const cached = pdfPreviewCache.get(key);
    if (cached) return cached;
  }

  const bytes =
    typeof source === 'string'
      ? dataUrlToBytes(source)
      : source instanceof Uint8Array
        ? source
        : new Uint8Array(source);

  const loadingTask = getDocument({ data: bytes });
  const pdf = await loadingTask.promise;

  try {
    const clampedPage = Math.min(Math.max(1, pageNumber), pdf.numPages);
    const page = await pdf.getPage(clampedPage);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.max(0.5, Math.min(3, maxWidth / Math.max(1, baseViewport.width)));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas rendering context is unavailable.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const result: PdfThumbEntry = {
      dataUrl: canvas.toDataURL('image/jpeg', quality),
      numPages: pdf.numPages,
    };

    if (typeof source === 'string') {
      const key = cacheKeyFor(source, pageNumber, maxWidth);
      if (pdfPreviewCache.size > 60) {
        const firstKey = pdfPreviewCache.keys().next().value;
        if (firstKey) pdfPreviewCache.delete(firstKey);
      }
      pdfPreviewCache.set(key, result);
    }

    return result;
  } finally {
    await loadingTask.destroy();
  }
}

export interface PreparedPdfUpload {
  dataUrl: string;
  isPdf: boolean;
  numPages: number;
  convertedFromLargePdf: boolean;
}

/**
 * Handles uploaded PDF files:
 * - If the PDF fits inside Firestore's attachment limit (<= 750KB base64), preserves the native PDF Data URL
 *   and validates its page count with pdf.js.
 * - If the PDF is larger than ~540KB raw, renders its first page(s) to an A4 portrait HD JPEG so it still
 *   uploads and syncs smoothly without failing size checks.
 */
export async function preparePdfUpload(file: File): Promise<PreparedPdfUpload> {
  const rawBuffer = await file.arrayBuffer();
  const dataUrl = await fileToDataUrl(new Blob([rawBuffer], { type: 'application/pdf' }));

  const rendered = await renderPdfPageToImage(new Uint8Array(rawBuffer), {
    pageNumber: 1,
    maxWidth: 1240,
    quality: 0.9,
  });

  if (dataUrl.length <= VALIDATION_BOUNDS.imageDataUrlMaxLength) {
    // Prime page-1 preview cache immediately for crisp UI rendering
    const key = cacheKeyFor(dataUrl, 1, 900);
    pdfPreviewCache.set(key, rendered);
    return {
      dataUrl,
      isPdf: true,
      numPages: rendered.numPages,
      convertedFromLargePdf: false,
    };
  }

  // Fallback for oversized PDFs: fit to A4 portrait HD JPEG under VALIDATION_BOUNDS.imageDataUrlMaxLength
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Could not convert large PDF page to image.'));
    img.src = rendered.dataUrl;
  });

  const targetW = 1100;
  const targetH = 1556; // A4 portrait ratio
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);

  const scale = Math.min(targetW / img.width, targetH / img.height);
  const drawW = Math.round(img.width * scale);
  const drawH = Math.round(img.height * scale);
  ctx.drawImage(img, Math.round((targetW - drawW) / 2), Math.round((targetH - drawH) / 2), drawW, drawH);

  let q = 0.88;
  let jpegUrl = canvas.toDataURL('image/jpeg', q);
  while (jpegUrl.length > VALIDATION_BOUNDS.imageDataUrlMaxLength && q > 0.35) {
    q = Number((q - 0.1).toFixed(2));
    jpegUrl = canvas.toDataURL('image/jpeg', q);
  }

  return {
    dataUrl: jpegUrl,
    isPdf: false,
    numPages: rendered.numPages,
    convertedFromLargePdf: true,
  };
}
