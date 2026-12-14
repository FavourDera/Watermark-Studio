import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ExportConfig,
  WatermarkConfig,
  WorkspaceImage,
} from '../types/watermark';
import {
  buildOutputFileName,
  drawWatermarkOnCanvas,
  formatFileSize,
  getTargetMimeAndExt,
  loadImageElement,
} from '../utils/watermarkEngine';

interface GalleryCardProps {
  image: WorkspaceImage;
  config: WatermarkConfig;
  exportConfig: ExportConfig;
  onToggleSelect: (id: string) => void;
  onCompare: (id: string) => void;
  onDownloadSingle: (id: string) => void;
  onRemove: (id: string) => void;
  onRename: (id: string, customOutputName: string | null) => void;
}

export const GalleryCard: React.FC<GalleryCardProps> = ({
  image,
  config,
  exportConfig,
  onToggleSelect,
  onCompare,
  onDownloadSingle,
  onRemove,
  onRename,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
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

        const canvas = canvasRef.current;
        if (!canvas) return;

        const maxPreview = 640;
        let w = baseImg.naturalWidth;
        let h = baseImg.naturalHeight;
        if (Math.max(w, h) > maxPreview) {
          const ratio = maxPreview / Math.max(w, h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }

        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(baseImg, 0, 0, w, h);
        drawWatermarkOnCanvas(ctx, w, h, config, logoImg);
      } catch {
        // Ignore transient decode issues
      }
    }, 24);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [image.originalUrl, config]);

  const outputFileName = buildOutputFileName(image, exportConfig);
  const { ext } = getTargetMimeAndExt(image.mimeType, exportConfig.format);

  const startEditing = () => {
    const initial =
      image.customOutputName ??
      `${exportConfig.filenamePrefix}${image.baseName}${exportConfig.filenameSuffix}`;
    setDraftName(initial);
    setIsEditingName(true);
  };

  const commitRename = () => {
    const cleaned = draftName.trim();
    if (!cleaned) {
      onRename(image.id, null);
    } else {
      onRename(image.id, cleaned);
    }
    setIsEditingName(false);
  };

  const handleSingleDownloadClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await onDownloadSingle(image.id);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <article
      className={`group bg-white rounded-xl border transition-all overflow-hidden flex flex-col ${
        image.selected
          ? 'border-blue-600 ring-2 ring-blue-600/15'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Thumbnail Viewport */}
      <div
        onClick={() => onCompare(image.id)}
        className="relative aspect-[4/3] bg-slate-100 flex items-center justify-center p-3 cursor-pointer overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          aria-label={`Watermarked preview of ${image.originalFileName}`}
          className="max-w-full max-h-full w-auto h-auto object-contain rounded-xs shadow-xs"
        />

        {/* Top-left selection toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect(image.id);
          }}
          aria-pressed={image.selected}
          aria-label={
            image.selected
              ? `Deselect ${image.originalFileName}`
              : `Select ${image.originalFileName}`
          }
          className={`absolute top-2.5 left-2.5 w-7 h-7 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
            image.selected
              ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
              : 'bg-white/95 border-slate-300 text-transparent hover:border-blue-500 shadow-xs'
          }`}
        >
          <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
        </button>

        {/* Top-right action toolbar */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCompare(image.id);
            }}
            title="Compare before and after"
            aria-label={`Compare ${image.originalFileName}`}
            className="w-8 h-8 rounded-md bg-white/95 border border-slate-200 text-slate-700 hover:text-blue-600 hover:border-slate-300 flex items-center justify-center shadow-xs cursor-pointer"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleSingleDownloadClick}
            disabled={isDownloading}
            title="Download watermarked image"
            aria-label={`Download ${outputFileName}`}
            className="w-8 h-8 rounded-md bg-white/95 border border-slate-200 text-slate-700 hover:text-blue-600 hover:border-slate-300 flex items-center justify-center shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove(image.id);
            }}
            title="Remove from workspace"
            aria-label={`Remove ${image.originalFileName}`}
            className="w-8 h-8 rounded-md bg-white/95 border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 flex items-center justify-center shadow-xs cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Card Footer */}
      <div className="px-3.5 py-3 border-t border-slate-100 flex flex-col gap-1.5">
        {isEditingName ? (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={draftName}
              autoFocus
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') setIsEditingName(false);
              }}
              aria-label="Custom export filename"
              className="flex-1 min-w-0 px-2 py-1 text-xs font-medium text-slate-900 bg-slate-50 border border-blue-500 rounded focus:outline-none"
            />
            <span className="text-xs font-mono text-slate-500 shrink-0">
              .{ext}
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 min-w-0">
            <button
              type="button"
              onClick={startEditing}
              title="Click to rename exported file"
              className="text-left text-xs font-semibold text-slate-900 hover:text-blue-600 truncate cursor-pointer flex items-center gap-1.5 min-w-0"
            >
              <span className="truncate">{outputFileName}</span>
              <Pencil
                className="w-3 h-3 text-slate-400 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                aria-hidden="true"
              />
            </button>
            {image.customOutputName !== null && (
              <button
                type="button"
                onClick={() => onRename(image.id, null)}
                title="Revert to batch naming rule"
                aria-label="Revert custom filename"
                className="p-1 text-slate-400 hover:text-slate-700 shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Quiet unboxed metadata line */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums truncate">
          <span>
            {image.width} × {image.height}
          </span>
          <span aria-hidden="true">·</span>
          <span className="uppercase">{ext}</span>
          {image.fileSize > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{formatFileSize(image.fileSize)}</span>
            </>
          )}
        </div>
      </div>
    </article>
  );
};
