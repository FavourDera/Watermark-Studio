import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ComparisonModal } from './components/ComparisonModal';
import { ConfigSidebar } from './components/ConfigSidebar';
import { GalleryWorkspace } from './components/GalleryWorkspace';
import { TopBar } from './components/TopBar';
import {
  ExportConfig,
  WatermarkConfig,
  WorkspaceImage,
} from './types/watermark';
import {
  BatchExportProgress,
  downloadImagesAsZip,
} from './utils/exportZip';
import {
  DEFAULT_EXPORT_CONFIG,
  DEFAULT_WATERMARK_CONFIG,
  SAMPLE_PHOTOS,
  exportImageBlob,
  loadImageElement,
  splitFileName,
  triggerBlobDownload,
} from './utils/watermarkEngine';

const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

function isSupportedImageFile(file: File): boolean {
  if (ACCEPTED_MIME_TYPES.has(file.type.toLowerCase())) return true;
  return /\.(jpe?g|png|webp)$/i.test(file.name);
}

function inferMimeFromName(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export default function App() {
  const [images, setImages] = useState<WorkspaceImage[]>([]);
  const [config, setConfig] = useState<WatermarkConfig>(DEFAULT_WATERMARK_CONFIG);
  const [exportConfig, setExportConfig] = useState<ExportConfig>(
    DEFAULT_EXPORT_CONFIG
  );
  const [history, setHistory] = useState<WatermarkConfig[]>([]);
  const [comparingId, setComparingId] = useState<string | null>(null);
  const [exportProgress, setExportProgress] =
    useState<BatchExportProgress | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastEditTimeRef = useRef<number>(0);
  const imagesRef = useRef<WorkspaceImage[]>(images);
  imagesRef.current = images;

  // Revoke any remaining blob URLs on unmount
  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => {
        if (img.originalUrl.startsWith('blob:')) {
          URL.revokeObjectURL(img.originalUrl);
        }
      });
    };
  }, []);

  // Auto-dismiss non-blocking notice banner
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleChangeConfig = useCallback(
    (updater: (prev: WatermarkConfig) => WatermarkConfig) => {
      const now = Date.now();
      const shouldPushHistory = now - lastEditTimeRef.current > 400;
      lastEditTimeRef.current = now;

      setConfig((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        if (shouldPushHistory) {
          setHistory((h) => [...h.slice(-39), prev]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistory((prevHistory) => {
      if (prevHistory.length === 0) return prevHistory;
      const previousConfig = prevHistory[prevHistory.length - 1];
      setConfig(previousConfig);
      lastEditTimeRef.current = 0;
      return prevHistory.slice(0, -1);
    });
  }, []);

  const handleReset = useCallback(() => {
    setHistory((h) => [...h.slice(-39), config]);
    setConfig(DEFAULT_WATERMARK_CONFIG);
    setExportConfig(DEFAULT_EXPORT_CONFIG);
    lastEditTimeRef.current = 0;
  }, [config]);

  const handleAddFiles = useCallback(async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const validFiles = incoming.filter(isSupportedImageFile);
    const skippedCount = incoming.length - validFiles.length;

    if (skippedCount > 0) {
      setNotice(
        `Skipped ${skippedCount} unsupported ${
          skippedCount === 1 ? 'file' : 'files'
        }. Supported formats: JPG, JPEG, PNG, WebP.`
      );
    }

    if (validFiles.length === 0) return;

    const loaded: WorkspaceImage[] = [];
    for (const file of validFiles) {
      const objectUrl = URL.createObjectURL(file);
      try {
        const imgEl = await loadImageElement(objectUrl);
        const { baseName } = splitFileName(file.name);
        loaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          originalFileName: file.name,
          baseName,
          customOutputName: null,
          mimeType: file.type || inferMimeFromName(file.name),
          fileSize: file.size,
          width: imgEl.naturalWidth,
          height: imgEl.naturalHeight,
          originalUrl: objectUrl,
          selected: true,
        });
      } catch {
        URL.revokeObjectURL(objectUrl);
      }
    }

    if (loaded.length > 0) {
      setImages((prev) => [...prev, ...loaded]);
    }
  }, []);

  const handleLoadSamples = useCallback(async () => {
    const existingIds = new Set(imagesRef.current.map((img) => img.id));
    const missingSamples = SAMPLE_PHOTOS.filter((s) => !existingIds.has(s.id));

    if (missingSamples.length === 0) {
      setNotice('All sample photos are already in the workspace.');
      return;
    }

    const loaded: WorkspaceImage[] = [];
    for (const sample of missingSamples) {
      try {
        const imgEl = await loadImageElement(sample.url);
        const { baseName } = splitFileName(sample.fileName);
        loaded.push({
          id: sample.id,
          originalFileName: sample.fileName,
          baseName,
          customOutputName: null,
          mimeType: 'image/jpeg',
          fileSize: 0,
          width: imgEl.naturalWidth,
          height: imgEl.naturalHeight,
          originalUrl: sample.url,
          selected: true,
          isSample: true,
        });
      } catch {
        // Ignore if sample fails to decode
      }
    }

    if (loaded.length > 0) {
      setImages((prev) => [...prev, ...loaded]);
    }
  }, []);

  const handleToggleSelect = useCallback((id: string) => {
    setImages((prev) =>
      prev.map((img) =>
        img.id === id ? { ...img, selected: !img.selected } : img
      )
    );
  }, []);

  const handleSelectAll = useCallback(() => {
    setImages((prev) => prev.map((img) => ({ ...img, selected: true })));
  }, []);

  const handleDeselectAll = useCallback(() => {
    setImages((prev) => prev.map((img) => ({ ...img, selected: false })));
  }, []);

  const handleRemoveImage = useCallback((id: string) => {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target && target.originalUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.originalUrl);
      }
      return prev.filter((img) => img.id !== id);
    });
    setComparingId((curr) => (curr === id ? null : curr));
  }, []);

  const handleClearAll = useCallback(() => {
    setImages((prev) => {
      prev.forEach((img) => {
        if (img.originalUrl.startsWith('blob:')) {
          URL.revokeObjectURL(img.originalUrl);
        }
      });
      return [];
    });
    setComparingId(null);
  }, []);

  const handleRenameImage = useCallback(
    (id: string, customOutputName: string | null) => {
      setImages((prev) =>
        prev.map((img) =>
          img.id === id ? { ...img, customOutputName } : img
        )
      );
    },
    []
  );

  const handleDownloadSingle = useCallback(
    async (id: string) => {
      const target = imagesRef.current.find((img) => img.id === id);
      if (!target) return;
      try {
        const { blob, fileName } = await exportImageBlob(
          target,
          config,
          exportConfig
        );
        triggerBlobDownload(blob, fileName);
      } catch (err) {
        setNotice(
          err instanceof Error
            ? err.message
            : 'Unable to export the selected image.'
        );
      }
    },
    [config, exportConfig]
  );

  const handleDownloadSelectedZip = useCallback(async () => {
    const selected = imagesRef.current.filter((img) => img.selected);
    if (selected.length === 0 || exportProgress !== null) return;
    try {
      await downloadImagesAsZip(
        selected,
        config,
        exportConfig,
        'watermarked-selected.zip',
        setExportProgress
      );
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : 'Failed to package ZIP archive.'
      );
    } finally {
      setExportProgress(null);
    }
  }, [config, exportConfig, exportProgress]);

  const handleDownloadAllZip = useCallback(async () => {
    const all = imagesRef.current;
    if (all.length === 0 || exportProgress !== null) return;
    try {
      await downloadImagesAsZip(
        all,
        config,
        exportConfig,
        'watermarked-batch.zip',
        setExportProgress
      );
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : 'Failed to package ZIP archive.'
      );
    } finally {
      setExportProgress(null);
    }
  }, [config, exportConfig, exportProgress]);

  const comparingIndex = comparingId
    ? images.findIndex((img) => img.id === comparingId)
    : -1;
  const comparingImage =
    comparingIndex >= 0 ? images[comparingIndex] : null;

  const handlePrevComparison = useCallback(() => {
    if (images.length <= 1 || comparingIndex < 0) return;
    const prevIdx = (comparingIndex - 1 + images.length) % images.length;
    setComparingId(images[prevIdx].id);
  }, [images, comparingIndex]);

  const handleNextComparison = useCallback(() => {
    if (images.length <= 1 || comparingIndex < 0) return;
    const nextIdx = (comparingIndex + 1) % images.length;
    setComparingId(images[nextIdx].id);
  }, [images, comparingIndex]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleAddFiles(e.target.files);
          }
          e.target.value = '';
        }}
        className="hidden"
      />

      <TopBar
        imageCount={images.length}
        canUndo={history.length > 0}
        isExporting={exportProgress !== null}
        onAddImages={() => fileInputRef.current?.click()}
        onLoadSamples={handleLoadSamples}
        onUndo={handleUndo}
        onReset={handleReset}
        onDownloadAllZip={handleDownloadAllZip}
      />

      {notice && (
        <div
          role="status"
          className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 flex items-center justify-between gap-4 text-xs text-amber-900"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="p-1 text-amber-700 hover:text-amber-950 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row">
        <ConfigSidebar
          config={config}
          exportConfig={exportConfig}
          canUndo={history.length > 0}
          onChangeConfig={handleChangeConfig}
          onChangeExportConfig={setExportConfig}
          onUndo={handleUndo}
          onReset={handleReset}
        />

        <GalleryWorkspace
          images={images}
          config={config}
          exportConfig={exportConfig}
          exportProgress={exportProgress}
          onAddFiles={handleAddFiles}
          onOpenFilePicker={() => fileInputRef.current?.click()}
          onLoadSamples={handleLoadSamples}
          onToggleSelect={handleToggleSelect}
          onSelectAll={handleSelectAll}
          onDeselectAll={handleDeselectAll}
          onCompare={(id) => setComparingId(id)}
          onDownloadSingle={handleDownloadSingle}
          onDownloadSelectedZip={handleDownloadSelectedZip}
          onDownloadAllZip={handleDownloadAllZip}
          onRemoveImage={handleRemoveImage}
          onClearAll={handleClearAll}
          onRenameImage={handleRenameImage}
        />
      </div>

      {comparingImage && (
        <ComparisonModal
          image={comparingImage}
          totalCount={images.length}
          currentIndex={comparingIndex}
          config={config}
          exportConfig={exportConfig}
          onClose={() => setComparingId(null)}
          onPrev={handlePrevComparison}
          onNext={handleNextComparison}
          onToggleSelect={handleToggleSelect}
          onDownloadSingle={handleDownloadSingle}
        />
      )}
    </div>
  );
}
