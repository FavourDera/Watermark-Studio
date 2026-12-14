import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  MoveHorizontal,
  X,
} from 'lucide-react';
import {
  ExportConfig,
  WatermarkConfig,
  WorkspaceImage,
} from '../types/watermark';
import {
  buildOutputFileName,
  drawWatermarkOnCanvas,
  loadImageElement,
} from '../utils/watermarkEngine';

interface ComparisonModalProps {
  image: WorkspaceImage;
  totalCount: number;
  currentIndex: number;
  config: WatermarkConfig;
  exportConfig: ExportConfig;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleSelect: (id: string) => void;
  onDownloadSingle: (id: string) => void;
}

type ViewMode = 'split' | 'watermarked' | 'original';

export const ComparisonModal: React.FC<ComparisonModalProps> = ({
  image,
  totalCount,
  currentIndex,
  config,
  exportConfig,
  onClose,
  onPrev,
  onNext,
  onToggleSelect,
  onDownloadSingle,
}) => {
  const originalCanvasRef = useRef<HTMLCanvasElement>(null);
  const watermarkedCanvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [splitPercent, setSplitPercent] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Render high-res preview canvases (up to 1600px)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const baseImg = await loadImageElement(image.originalUrl);
        if (cancelled) return;

        let logoImg: HTMLImageElement | null = null;
        if (
          (config.mode === 'logo' || config.mode === 'both') &&
          config.logoDataUrl
        ) {
          try {
            logoImg = await loadImageElement(config.logoDataUrl);
          } catch {
            logoImg = null;
          }
        }
        if (cancelled) return;

        const maxDim = 1600;
        let w = baseImg.naturalWidth;
        let h = baseImg.naturalHeight;
        if (Math.max(w, h) > maxDim) {
          const ratio = maxDim / Math.max(w, h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }

        const origCanvas = originalCanvasRef.current;
        const wmCanvas = watermarkedCanvasRef.current;
        if (!origCanvas || !wmCanvas) return;

        origCanvas.width = w;
        origCanvas.height = h;
        wmCanvas.width = w;
        wmCanvas.height = h;

        const origCtx = origCanvas.getContext('2d');
        const wmCtx = wmCanvas.getContext('2d');
        if (!origCtx || !wmCtx) return;

        origCtx.imageSmoothingEnabled = true;
        origCtx.imageSmoothingQuality = 'high';
        origCtx.drawImage(baseImg, 0, 0, w, h);

        wmCtx.imageSmoothingEnabled = true;
        wmCtx.imageSmoothingQuality = 'high';
        wmCtx.drawImage(baseImg, 0, 0, w, h);
        drawWatermarkOnCanvas(wmCtx, w, h, config, logoImg);
      } catch {
        // Ignore transient render failure
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [image.originalUrl, config]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onPrev, onNext]);

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(2, Math.min(98, pct)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (viewMode !== 'split') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || viewMode !== 'split') return;
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const outputName = buildOutputFileName(image, exportConfig);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await onDownloadSingle(image.id);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Before and after comparison for ${image.originalFileName}`}
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h3 className="font-display text-sm font-semibold text-slate-900 truncate max-w-xs sm:max-w-md">
                {outputName}
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                {currentIndex + 1} / {totalCount}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              Original: {image.originalFileName} · {image.width} × {image.height}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* View Mode Segmented Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'split', label: 'Split' },
                  { id: 'watermarked', label: 'Watermarked' },
                  { id: 'original', label: 'Original' },
                ] as { id: ViewMode; label: string }[]
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onToggleSelect(image.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                image.selected
                  ? 'bg-blue-50 border-blue-600 text-blue-700'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{image.selected ? 'Selected' : 'Select'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isDownloading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isDownloading ? 'Exporting…' : 'Download'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison modal"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Interactive Comparison Canvas Stage */}
        <div className="relative flex-1 bg-slate-100 flex items-center justify-center p-4 sm:p-6 min-h-[340px] overflow-hidden select-none">
          {/* Prev / Next Navigation */}
          {totalCount > 1 && (
            <>
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous image"
                className="absolute left-3 z-20 w-9 h-9 rounded-full bg-white/95 border border-slate-200 text-slate-700 hover:text-slate-900 shadow-sm flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next image"
                className="absolute right-3 z-20 w-9 h-9 rounded-full bg-white/95 border border-slate-200 text-slate-700 hover:text-slate-900 shadow-sm flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}

          {/* Exact-size stage wrapping the canvas */}
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className={`relative inline-flex items-center justify-center max-w-full max-h-[68vh] rounded shadow-sm overflow-hidden ${
              viewMode === 'split' ? 'cursor-ew-resize touch-none' : ''
            }`}
          >
            {/* Base layer: Watermarked (always provides layout dimensions) */}
            <canvas
              ref={watermarkedCanvasRef}
              className={`block max-w-full max-h-[68vh] w-auto h-auto object-contain ${
                viewMode === 'original' ? 'opacity-0' : 'opacity-100'
              }`}
            />

            {/* Top layer: Original (clipped on split mode, full on original mode) */}
            <canvas
              ref={originalCanvasRef}
              style={{
                clipPath:
                  viewMode === 'split'
                    ? `inset(0 ${100 - splitPercent}% 0 0)`
                    : viewMode === 'original'
                      ? 'inset(0 0 0 0)'
                      : 'inset(0 100% 0 0)',
              }}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
            />

            {/* Split Divider Line & Handle */}
            {viewMode === 'split' && (
              <>
                <div
                  style={{ left: `${splitPercent}%` }}
                  className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.25)] pointer-events-none"
                >
                  <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-slate-300 shadow-md flex items-center justify-center text-slate-700">
                    <MoveHorizontal className="w-4 h-4" aria-hidden="true" />
                  </div>
                </div>

                {/* Scrim labels */}
                <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-slate-900/75 text-white text-xs font-medium pointer-events-none">
                  Original
                </span>
                <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-slate-900/75 text-white text-xs font-medium pointer-events-none">
                  Watermarked
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
