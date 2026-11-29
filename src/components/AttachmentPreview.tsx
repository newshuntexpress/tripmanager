import React, { useEffect, useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { isPdfDataUrl, renderPdfPageToImage } from '../utils/pdfRenderer';

interface AttachmentPreviewProps {
  src: string;
  alt: string;
  compact?: boolean;
  maxWidth?: number;
  className?: string;
}

export const AttachmentPreview: React.FC<AttachmentPreviewProps> = ({
  src,
  alt,
  compact = false,
  maxWidth,
  className = '',
}) => {
  const isPdf = isPdfDataUrl(src);
  const [pdfThumb, setPdfThumb] = useState<string | null>(null);
  const [numPages, setNumPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(isPdf);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    if (!isPdf) {
      setPdfThumb(null);
      setLoading(false);
      setFailed(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setFailed(false);

    void renderPdfPageToImage(src, {
      pageNumber: 1,
      maxWidth: maxWidth ?? (compact ? 240 : 900),
      quality: compact ? 0.78 : 0.9,
    })
      .then((res) => {
        if (!cancelled) {
          setPdfThumb(res.dataUrl);
          setNumPages(res.numPages);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [src, isPdf, compact, maxWidth]);

  if (!isPdf) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className={className || 'w-full h-full object-contain'}
      />
    );
  }

  return (
    <div className={`relative w-full h-full bg-white flex items-center justify-center overflow-hidden ${className}`}>
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-1 text-slate-400">
          <Loader2 className={compact ? 'w-3.5 h-3.5 animate-spin' : 'w-5 h-5 animate-spin'} />
          {!compact && <span className="text-[11px] font-medium">Rendering PDF...</span>}
        </div>
      ) : pdfThumb && !failed ? (
        <img
          src={pdfThumb}
          alt={alt}
          className="w-full h-full object-contain"
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 text-rose-600 p-2 text-center">
          <FileText className={compact ? 'w-4 h-4' : 'w-8 h-8'} />
          {!compact && <span className="text-xs font-semibold text-slate-700">PDF Document</span>}
        </div>
      )}

      {/* Crisp PDF badge */}
      <span
        className={`absolute bottom-1 end-1 rounded font-mono font-bold tracking-tight bg-rose-600 text-white shadow-sm leading-none ${
          compact ? 'px-1 py-0.5 text-[7px]' : 'px-1.5 py-0.5 text-[10px]'
        }`}
      >
        PDF{!compact && numPages > 1 ? ` · ${numPages}p` : ''}
      </span>
    </div>
  );
};
