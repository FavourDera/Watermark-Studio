import React, { useState } from 'react';
import {
  CheckSquare,
  Download,
  ImagePlus,
  Images,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ExportConfig,
  WatermarkConfig,
  WorkspaceImage,
} from '../types/watermark';
import { BatchExportProgress } from '../utils/exportZip';
import { GalleryCard } from './GalleryCard';

interface GalleryWorkspaceProps {
  images: WorkspaceImage[];
  config: WatermarkConfig;
  exportConfig: ExportConfig;
  exportProgress: BatchExportProgress | null;
  onAddFiles: (files: FileList | File[]) => void;
  onOpenFilePicker: () => void;
  onLoadSamples: () => void;
  onToggleSelect: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onCompare: (id: string) => void;
  onDownloadSingle: (id: string) => void;
  onDownloadSelectedZip: () => void;
  onDownloadAllZip: () => void;
  onRemoveImage: (id: string) => void;
  onClearAll: () => void;
  onRenameImage: (id: string, customOutputName: string | null) => void;
}

export const GalleryWorkspace: React.FC<GalleryWorkspaceProps> = ({
  images,
  config,
  exportConfig,
  exportProgress,
  onAddFiles,
  onOpenFilePicker,
  onLoadSamples,
  onToggleSelect,
  onSelectAll,
  onDeselectAll,
  onCompare,
  onDownloadSingle,
  onDownloadSelectedZip,
  onDownloadAllZip,
  onRemoveImage,
  onClearAll,
  onRenameImage,
}) => {
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragCounterRef = React.useRef(0);

  const selectedCount = images.filter((img) => img.selected).length;
  const isExporting = exportProgress !== null;

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.types.includes('Files')) {
      dragCounterRef.current += 1;
      setIsDraggingOver(true);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(e.dataTransfer.files);
    }
  };

  return (
    <main
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex-1 min-w-0 bg-slate-50 flex flex-col"
    >
      {/* Drag-and-Drop Overlay when workspace already has images */}
      {isDraggingOver && images.length > 0 && (
        <div className="fixed inset-0 lg:left-[356px] z-40 bg-blue-600/10 backdrop-blur-[2px] border-2 border-dashed border-blue-600 m-4 rounded-xl flex items-center justify-center pointer-events-none">
          <div className="bg-white px-6 py-4 rounded-xl border border-blue-200 shadow-lg text-center">
            <Upload className="w-6 h-6 text-blue-600 mx-auto mb-2" aria-hidden="true" />
            <p className="font-display text-sm font-semibold text-slate-900">
              Drop images to add to batch
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              JPG, JPEG, PNG, or WebP
            </p>
          </div>
        </div>
      )}

      {/* Workspace Batch Toolbar */}
      {images.length > 0 && (
        <div className="bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-slate-900 font-mono tabular-nums">
              {images.length} {images.length === 1 ? 'image' : 'images'}
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-sm text-slate-600 font-mono tabular-nums">
              {selectedCount} selected
            </span>

            <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={
                  selectedCount === images.length ? onDeselectAll : onSelectAll
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {selectedCount === images.length ? (
                  <>
                    <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Deselect All</span>
                  </>
                ) : (
                  <>
                    <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Select All</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenFilePicker}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add More</span>
              </button>

              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onDownloadSelectedZip}
              disabled={selectedCount === 0 || isExporting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                Download Selected ({selectedCount})
              </span>
            </button>

            <button
              type="button"
              onClick={onDownloadAllZip}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download All ZIP</span>
            </button>
          </div>
        </div>
      )}

      {/* Batch Export Progress Strip */}
      {exportProgress && (
        <div className="bg-blue-50 border-b border-blue-200 px-6 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs font-semibold text-blue-900 whitespace-nowrap font-mono tabular-nums">
              {exportProgress.completed} / {exportProgress.total}
            </span>
            <span className="text-xs text-blue-800 truncate">
              Processing {exportProgress.currentFileName}
            </span>
          </div>
          <div className="w-36 h-1.5 bg-blue-200 rounded-full overflow-hidden shrink-0">
            <div
              style={{
                width: `${Math.round(
                  (exportProgress.completed / Math.max(1, exportProgress.total)) *
                    100
                )}%`,
              }}
              className="h-full bg-blue-600 transition-all duration-150"
            />
          </div>
        </div>
      )}

      {/* Empty State or Gallery Grid */}
      {images.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
          <div
            className={`w-full max-w-2xl bg-white rounded-xl border-2 border-dashed p-10 sm:p-14 text-center transition-colors ${
              isDraggingOver
                ? 'border-blue-600 bg-blue-50/40'
                : 'border-slate-300'
            }`}
          >
            <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center mx-auto mb-5">
              <Images className="w-6 h-6" aria-hidden="true" />
            </div>

            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight text-balance">
              Batch watermark your images privately in the browser
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Drag and drop multiple photos here, configure your text or logo
              watermark once, compare before and after, and export only the
              images you select.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenFilePicker}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Select Images</span>
              </button>

              <button
                type="button"
                onClick={onLoadSamples}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Try 4 Sample Photos</span>
              </button>
            </div>

            <p className="mt-6 text-xs text-slate-500">
              Supports JPG, JPEG, PNG, and WebP · Original dimensions preserved ·
              Files never leave your device
            </p>
          </div>
        </div>
      ) : (
        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {images.map((img) => (
              <GalleryCard
                key={img.id}
                image={img}
                config={config}
                exportConfig={exportConfig}
                onToggleSelect={onToggleSelect}
                onCompare={onCompare}
                onDownloadSingle={onDownloadSingle}
                onRemove={onRemoveImage}
                onRename={onRenameImage}
              />
            ))}
          </div>
        </div>
      )}
    </main>
  );
};
