import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eraser,
  Eye,
  Highlighter,
  Maximize2,
  RotateCcw,
  RotateCw,
  ScanLine,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  FULL_CORNERS,
  FilterPreviewItem,
  MarkupStroke,
  QuadCorners,
  SCAN_QUALITY_SPECS,
  ScanFilterPreset,
  ScanQualityPreset,
  applyMarkupToScan,
  detectDocumentCorners,
  generateFilterThumbnails,
  loadImageElement,
  prepareRawScanImage,
  warpAndEnhanceScan,
} from '../utils/imageProcessor';
import { useLanguage } from '../i18n/LanguageContext';

interface CamScannerEditorProps {
  rawImageUrl: string;
  initialStep?: 'crop' | 'enhance';
  onCancel: () => void;
  onApply: (processedA4DataUrl: string) => void;
}

const FILTER_OPTIONS: { id: ScanFilterPreset; label: string }[] = [
  { id: 'magic', label: 'Magic Color' },
  { id: 'superclean', label: 'Super Clean' },
  { id: 'bw', label: 'B&W' },
  { id: 'bw2', label: 'B&W 2' },
  { id: 'grayscale', label: 'Grayscale' },
  { id: 'lighten', label: 'Lighten' },
  { id: 'original', label: 'Original' },
];

const QUALITY_OPTIONS: { id: ScanQualityPreset; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'high', label: 'High' },
  { id: 'hd', label: 'Ultra HD' },
];

export const CamScannerEditor: React.FC<CamScannerEditorProps> = ({
  rawImageUrl,
  initialStep = 'crop',
  onCancel,
  onApply,
}) => {
  const { t } = useLanguage();
  const [workingUrl, setWorkingUrl] = useState(rawImageUrl);
  const [corners, setCorners] = useState<QuadCorners>(FULL_CORNERS);
  const [step, setStep] = useState<'crop' | 'enhance'>(initialStep);

  // Enhancement controls
  const [filter, setFilter] = useState<ScanFilterPreset>('magic');
  const [quality, setQuality] = useState<ScanQualityPreset>('hd');
  const [brightness, setBrightness] = useState(4);
  const [contrast, setContrast] = useState(14);
  const [sharpness, setSharpness] = useState(55);
  const [removeShadows, setRemoveShadows] = useState(true);
  const [denoise, setDenoise] = useState(true);
  const [showSliders, setShowSliders] = useState(false);

  // Preview, thumbnails, compare, zoom
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [originalWarpedUrl, setOriginalWarpedUrl] = useState<string | null>(null);
  const [previewMeta, setPreviewMeta] = useState<{ width: number; height: number; kb: number } | null>(
    null
  );
  const [filterThumbs, setFilterThumbs] = useState<FilterPreviewItem[]>([]);
  const [processing, setProcessing] = useState(false);
  const [comparingOriginal, setComparingOriginal] = useState(false);
  const [zoom2x, setZoom2x] = useState(false);

  // Markup / Retouch tools
  const [markupTool, setMarkupTool] = useState<'none' | 'whiteout' | 'highlight'>('none');
  const [strokes, setStrokes] = useState<MarkupStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<MarkupStroke | null>(null);

  // Crop stage drag + magnifier loupe
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const workingImgRef = useRef<HTMLImageElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    setWorkingUrl(rawImageUrl);
    setStep(initialStep);
    setPreviewUrl(null);
    setOriginalWarpedUrl(null);
    setFilterThumbs([]);
    setStrokes([]);
    setActiveStroke(null);
    setMarkupTool('none');

    void loadImageElement(rawImageUrl)
      .then((img) => {
        if (active) workingImgRef.current = img;
      })
      .catch(() => {
        // Ignore preload error
      });

    if (initialStep === 'enhance') {
      setCorners(FULL_CORNERS);
    } else {
      void detectDocumentCorners(rawImageUrl).then((detected) => {
        if (active) setCorners(detected);
      });
    }

    return () => {
      active = false;
    };
  }, [rawImageUrl, initialStep]);

  // Generate live filter mini-thumbnails when entering Step 2
  useEffect(() => {
    if (step !== 'enhance') return;
    let cancelled = false;
    void generateFilterThumbnails(workingUrl, corners).then((thumbs) => {
      if (!cancelled) setFilterThumbs(thumbs);
    });
    return () => {
      cancelled = true;
    };
  }, [step, workingUrl, corners]);

  // Render original un-enhanced warp for Before/After comparison
  useEffect(() => {
    if (step !== 'enhance') return;
    let cancelled = false;
    void warpAndEnhanceScan(workingUrl, corners, {
      filter: 'original',
      quality: 'standard',
      brightness: 0,
      contrast: 0,
      sharpness: 0,
      removeShadows: false,
      denoise: false,
    }).then((res) => {
      if (!cancelled) setOriginalWarpedUrl(res.dataUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [step, workingUrl, corners]);

  // Re-render live A4 enhanced preview whenever enhancement settings change
  useEffect(() => {
    if (step !== 'enhance') return;
    let cancelled = false;
    setProcessing(true);
    void warpAndEnhanceScan(workingUrl, corners, {
      filter,
      quality,
      brightness,
      contrast,
      sharpness,
      removeShadows: filter === 'original' ? false : removeShadows,
      denoise: filter === 'original' ? false : denoise,
    })
      .then((res) => {
        if (!cancelled) {
          setPreviewUrl(res.dataUrl);
          setPreviewMeta({
            width: res.width,
            height: res.height,
            kb: Math.max(1, Math.round(res.byteEstimate / 1024)),
          });
        }
      })
      .finally(() => {
        if (!cancelled) setProcessing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    step,
    workingUrl,
    corners,
    filter,
    quality,
    brightness,
    contrast,
    sharpness,
    removeShadows,
    denoise,
  ]);

  // Draw 2.5x zoomed magnifier loupe while dragging a corner handle
  useEffect(() => {
    if (draggingIndex === null || step !== 'crop') return;
    const canvas = loupeCanvasRef.current;
    const img = workingImgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const corner = corners[draggingIndex];
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const cx = corner.x * iw;
    const cy = corner.y * ih;
    const srcSpan = Math.min(iw, ih) * 0.16;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, size, size);

    ctx.drawImage(
      img,
      cx - srcSpan / 2,
      cy - srcSpan / 2,
      srcSpan,
      srcSpan,
      0,
      0,
      size,
      size
    );

    // Crosshair target
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [draggingIndex, corners, step]);

  const updateCornerFromPointer = (clientX: number, clientY: number, index: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const nx = Math.min(0.995, Math.max(0.005, (clientX - rect.left) / rect.width));
    const ny = Math.min(0.995, Math.max(0.005, (clientY - rect.top) / rect.height));
    setCorners((prev) => {
      const next = [...prev] as QuadCorners;
      next[index] = { x: nx, y: ny };
      return next;
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingIndex === null) return;
    e.preventDefault();
    updateCornerFromPointer(e.clientX, e.clientY, draggingIndex);
  };

  const handlePointerUp = () => {
    setDraggingIndex(null);
  };

  const handleAutoDetect = async () => {
    const detected = await detectDocumentCorners(workingUrl);
    setCorners(detected);
  };

  const handleRotate = async (deg: 90 | 270) => {
    const rotated = await prepareRawScanImage(workingUrl, deg, false);
    setWorkingUrl(rotated.dataUrl);
    const img = await loadImageElement(rotated.dataUrl);
    workingImgRef.current = img;
    if (step === 'crop') {
      const detected = await detectDocumentCorners(rotated.dataUrl);
      setCorners(detected);
    } else {
      setCorners(FULL_CORNERS);
      setStrokes([]);
    }
  };

  const handleResetEnhancements = () => {
    setFilter('magic');
    setQuality('hd');
    setBrightness(4);
    setContrast(14);
    setSharpness(55);
    setRemoveShadows(true);
    setDenoise(true);
  };

  const handleSelectFilter = (nextFilter: ScanFilterPreset) => {
    setFilter(nextFilter);
    if (nextFilter === 'original') {
      setBrightness(0);
      setContrast(0);
      setSharpness(25);
      setRemoveShadows(false);
    } else if (nextFilter === 'superclean') {
      setBrightness(6);
      setContrast(18);
      setSharpness(62);
      setRemoveShadows(true);
      setDenoise(true);
    } else if (nextFilter === 'bw' || nextFilter === 'bw2') {
      setBrightness(4);
      setContrast(20);
      setSharpness(60);
      setRemoveShadows(true);
      setDenoise(true);
    } else {
      setBrightness(4);
      setContrast(14);
      setSharpness(55);
      setRemoveShadows(true);
      setDenoise(true);
    }
  };

  const getNormalizedPreviewPoint = (clientX: number, clientY: number) => {
    const el = previewContainerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)),
    };
  };

  const handleMarkupPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (markupTool === 'none' || comparingOriginal) return;
    const pt = getNormalizedPreviewPoint(e.clientX, e.clientY);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActiveStroke({
      tool: markupTool,
      size: markupTool === 'whiteout' ? 0.036 : 0.03,
      points: [pt],
    });
  };

  const handleMarkupPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeStroke) return;
    const pt = getNormalizedPreviewPoint(e.clientX, e.clientY);
    if (!pt) return;
    setActiveStroke((prev) =>
      prev ? { ...prev, points: [...prev.points, pt] } : null
    );
  };

  const handleMarkupPointerUp = () => {
    if (!activeStroke) return;
    setStrokes((prev) => [...prev, activeStroke]);
    setActiveStroke(null);
  };

  const buildFinalDataUrl = async (): Promise<string> => {
    let baseUrl = previewUrl;
    if (!baseUrl) {
      const res = await warpAndEnhanceScan(workingUrl, corners, {
        filter,
        quality,
        brightness,
        contrast,
        sharpness,
        removeShadows: filter === 'original' ? false : removeShadows,
        denoise: filter === 'original' ? false : denoise,
      });
      baseUrl = res.dataUrl;
    }
    if (strokes.length > 0) {
      const marked = await applyMarkupToScan(baseUrl, strokes, quality);
      return marked.dataUrl;
    }
    return baseUrl;
  };

  const handleDownloadScan = async () => {
    setProcessing(true);
    try {
      const finalUrl = await buildFinalDataUrl();
      const link = document.createElement('a');
      link.href = finalUrl;
      link.download = `MyFleetManager_Scan_${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmFinal = async () => {
    setProcessing(true);
    try {
      const finalUrl = await buildFinalDataUrl();
      onApply(finalUrl);
    } finally {
      setProcessing(false);
    }
  };

  const polygonPoints = corners.map((p) => `${p.x * 100},${p.y * 100}`).join(' ');
  // 3x3 perspective grid lines computed by interpolating opposite quad edges
  const lerpPoint = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({
    x: (a.x + (b.x - a.x) * t) * 100,
    y: (a.y + (b.y - a.y) * t) * 100,
  });

  const allStrokesToShow = activeStroke ? [...strokes, activeStroke] : strokes;
  const activeDisplayUrl = comparingOriginal && originalWarpedUrl ? originalWarpedUrl : previewUrl;
  const draggedOnLeft = draggingIndex !== null && corners[draggingIndex].x < 0.45;

  return (
    <div className="border border-slate-300 bg-slate-950 rounded-lg overflow-hidden text-white">
      {/* Studio Top Bar */}
      <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
          <ScanLine className="w-4 h-4 shrink-0" />
          <span>
            {step === 'crop' ? t.stepCropTitle : t.stepEnhanceTitle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {step === 'crop' ? (
            <>
              <button
                type="button"
                onClick={() => void handleAutoDetect()}
                title="Auto-detect document edges"
                className="px-2 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                {t.btnAuto}
              </button>
              <button
                type="button"
                onClick={() => setCorners(FULL_CORNERS)}
                title="Select full image"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" />
                {t.btnAll}
              </button>
              <button
                type="button"
                onClick={() => void handleRotate(270)}
                title="Rotate left 90°"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => void handleRotate(90)}
                title="Rotate right 90°"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setZoom2x(false);
                  setMarkupTool('none');
                  setStep('crop');
                }}
                className="px-2 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                {t.btnCrop}
              </button>
              <button
                type="button"
                onClick={() => void handleRotate(90)}
                title="Rotate 90°"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setZoom2x((prev) => !prev)}
                title="Toggle 2x inspection zoom"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded cursor-pointer ${
                  zoom2x
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                {zoom2x ? <ZoomOut className="w-3 h-3" /> : <ZoomIn className="w-3 h-3" />}
                {zoom2x ? '1x' : '2x'}
              </button>
              <button
                type="button"
                onPointerDown={() => setComparingOriginal(true)}
                onPointerUp={() => setComparingOriginal(false)}
                onPointerLeave={() => setComparingOriginal(false)}
                title="Hold to compare with original photo"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded cursor-pointer select-none ${
                  comparingOriginal
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                <Eye className="w-3 h-3" />
                {t.btnCompare}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel scan editor"
            className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stage Area */}
      {step === 'crop' ? (
        <div className="relative p-3 bg-slate-950 flex justify-center">
          {/* Magnifier Loupe during corner drag */}
          {draggingIndex !== null && (
            <div
              className={`absolute top-4 z-20 w-24 h-24 rounded-full border-2 border-emerald-400 shadow-xl overflow-hidden pointer-events-none bg-slate-900 ${
                draggedOnLeft ? 'right-4' : 'left-4'
              }`}
            >
              <canvas ref={loupeCanvasRef} width={96} height={96} className="w-full h-full block" />
            </div>
          )}

          <div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="relative inline-block select-none touch-none max-h-[340px] overflow-hidden"
          >
            <img
              src={workingUrl}
              alt="Document crop preview"
              draggable={false}
              className="max-h-[340px] w-auto object-contain block pointer-events-none"
            />
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <polygon
                points={polygonPoints}
                fill="rgba(16, 185, 129, 0.12)"
                stroke="#10b981"
                strokeWidth="0.75"
              />
              {[0.333, 0.666].map((t) => {
                const top = lerpPoint(corners[0], corners[1], t);
                const bottom = lerpPoint(corners[3], corners[2], t);
                const left = lerpPoint(corners[0], corners[3], t);
                const right = lerpPoint(corners[1], corners[2], t);
                return (
                  <g key={t} stroke="rgba(16, 185, 129, 0.45)" strokeWidth="0.35">
                    <line x1={top.x} y1={top.y} x2={bottom.x} y2={bottom.y} />
                    <line x1={left.x} y1={left.y} x2={right.x} y2={right.y} />
                  </g>
                );
              })}
            </svg>
            {corners.map((corner, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Corner handle ${idx + 1}`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDraggingIndex(idx);
                }}
                style={{
                  left: `${corner.x * 100}%`,
                  top: `${corner.y * 100}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-emerald-500/90 border-2 border-white shadow-md cursor-grab active:cursor-grabbing flex items-center justify-center"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-3 bg-slate-900 space-y-2.5">
          {/* Quality & Resolution Strip */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center p-0.5 bg-slate-800 rounded-md border border-slate-700">
              {QUALITY_OPTIONS.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQuality(q.id)}
                  className={`px-2 py-1 text-[10px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    quality === q.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              {previewMeta
                ? `${previewMeta.width}×${previewMeta.height} · ${previewMeta.kb} KB`
                : `${SCAN_QUALITY_SPECS[quality].width}×${SCAN_QUALITY_SPECS[quality].height}`}
            </span>
          </div>

          {/* A4 Live Filtered Preview with Zoom & Retouch Canvas */}
          <div
            className={`bg-slate-950/70 rounded-md border border-slate-800 p-2 flex justify-center ${
              zoom2x ? 'overflow-auto max-h-[300px]' : ''
            }`}
          >
            <div
              ref={previewContainerRef}
              onPointerDown={handleMarkupPointerDown}
              onPointerMove={handleMarkupPointerMove}
              onPointerUp={handleMarkupPointerUp}
              onPointerLeave={handleMarkupPointerUp}
              className={`relative aspect-[210/297] bg-white border border-slate-700 overflow-hidden select-none ${
                zoom2x ? 'h-[520px] shrink-0' : 'h-[260px]'
              } ${markupTool !== 'none' && !comparingOriginal ? 'touch-none cursor-crosshair' : ''}`}
            >
              {activeDisplayUrl && (
                <img
                  src={activeDisplayUrl}
                  alt="Enhanced A4 scan preview"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
              )}

              {/* Live SVG Markup Overlay (Whiteout / Highlighter) */}
              {!comparingOriginal && allStrokesToShow.length > 0 && (
                <svg
                  viewBox="0 0 100 141.4"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {allStrokesToShow.map((s, sIdx) => {
                    const d = s.points
                      .map((p, pIdx) => `${pIdx === 0 ? 'M' : 'L'} ${p.x * 100} ${p.y * 141.4}`)
                      .join(' ');
                    return (
                      <path
                        key={sIdx}
                        d={d}
                        fill="none"
                        stroke={
                          s.tool === 'whiteout' ? '#ffffff' : 'rgba(250, 204, 21, 0.45)'
                        }
                        strokeWidth={s.size * 100}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    );
                  })}
                </svg>
              )}

              {comparingOriginal && (
                <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-semibold bg-amber-500 text-slate-950 rounded">
                  Original
                </span>
              )}

              {processing && (
                <div className="absolute inset-0 bg-slate-950/45 flex items-center justify-center text-xs font-medium text-white">
                  {t.cleaningWait}
                </div>
              )}
            </div>
          </div>

          {/* Live Thumbnail Filter Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {FILTER_OPTIONS.map((opt) => {
              const thumb = filterThumbs.find((t) => t.id === opt.id)?.dataUrl;
              const isSelected = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectFilter(opt.id)}
                  className={`shrink-0 w-[64px] rounded-md border p-1 transition-colors cursor-pointer flex flex-col items-center gap-1 ${
                    isSelected
                      ? 'bg-emerald-950/80 border-emerald-400 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <div className="w-10 h-14 bg-white rounded-sm overflow-hidden border border-slate-600 flex items-center justify-center">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={opt.label}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[9px] text-slate-400">...</span>
                    )}
                  </div>
                  <span className="text-[10px] font-medium truncate w-full text-center">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* CamScanner Quick Toggles + Retouch Tools Row */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap pt-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setRemoveShadows((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                  removeShadows && filter !== 'original'
                    ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                <Sun className="w-3 h-3" />
                {t.btnCleanShadows}
              </button>

              <button
                type="button"
                onClick={() => setShowSliders((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                  showSliders
                    ? 'bg-emerald-600 border-emerald-500 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
                {t.btnTune}
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setMarkupTool((prevTool) => (prevTool === 'whiteout' ? 'none' : 'whiteout'))
                }
                title="Whiteout brush to erase spots or smudges"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                  markupTool === 'whiteout'
                    ? 'bg-white text-slate-900 border-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Eraser className="w-3 h-3" />
                {t.btnErase}
              </button>
              <button
                type="button"
                onClick={() =>
                  setMarkupTool((prevTool) => (prevTool === 'highlight' ? 'none' : 'highlight'))
                }
                title="Highlight marker pen"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                  markupTool === 'highlight'
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Highlighter className="w-3 h-3" />
                {t.btnMark}
              </button>
              {strokes.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                    title="Undo last stroke"
                    className="p-1 text-slate-300 bg-slate-800 border border-slate-700 hover:bg-slate-700 rounded cursor-pointer"
                  >
                    <Undo2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setStrokes([])}
                    title="Clear all marks"
                    className="p-1 text-red-300 bg-slate-800 border border-slate-700 hover:bg-slate-700 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Expandable Fine-Tuning Sliders */}
          {showSliders && (
            <div className="p-2.5 bg-slate-800/70 rounded-md border border-slate-700 space-y-2 text-[11px] text-slate-300">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="space-y-1">
                  <span className="flex items-center justify-between">
                    <span>{t.sharpnessLabel}</span>
                    <span className="font-mono tabular-nums">{sharpness}</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sharpness}
                    onChange={(e) => setSharpness(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="flex items-center justify-between">
                    <span>{t.brightnessLabel}</span>
                    <span className="font-mono tabular-nums">{brightness}</span>
                  </span>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="flex items-center justify-between">
                    <span>{t.contrastLabel}</span>
                    <span className="font-mono tabular-nums">{contrast}</span>
                  </span>
                  <input
                    type="range"
                    min={-20}
                    max={60}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </label>
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={denoise}
                    onChange={(e) => setDenoise(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  {t.denoiseLabel}
                </label>
                <button
                  type="button"
                  onClick={handleResetEnhancements}
                  className="text-[11px] text-emerald-400 hover:underline cursor-pointer"
                >
                  {t.resetDefaults}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Studio Bottom Action Bar */}
      <div className="px-2.5 sm:px-3.5 py-2 sm:py-2.5 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
        >
          {t.btnCancel}
        </button>

        {step === 'crop' ? (
          <button
            type="button"
            onClick={() => setStep('enhance')}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{t.btnNextEnhance}</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={processing}
              onClick={() => void handleDownloadScan()}
              title="Download clean A4 JPEG"
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              JPEG
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => void handleConfirmFinal()}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{t.btnSaveA4Scan}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
