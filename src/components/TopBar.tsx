import React from 'react';
import { Download } from 'lucide-react';

interface TopBarProps {
  imageCount: number;
  canUndo: boolean;
  isExporting: boolean;
  onAddImages: () => void;
  onLoadSamples: () => void;
  onUndo: () => void;
  onReset: () => void;
  onDownloadAllZip: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  imageCount,
  canUndo,
  isExporting,
  onAddImages,
  onLoadSamples,
  onUndo,
  onReset,
  onDownloadAllZip,
}) => {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Single-element Brand Wordmark */}
      <a
        href="#top"
        onClick={(e) => e.preventDefault()}
        className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
      >
        Watermark Studio
      </a>

      {/* Zone 2: Clean single-line studio actions */}
      <nav aria-label="Studio actions" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
        <button
          type="button"
          onClick={onAddImages}
          className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Add Images
        </button>
        <button
          type="button"
          onClick={onLoadSamples}
          className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Sample Batch
        </button>
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:no-underline"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={onReset}
          className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Reset Settings
        </button>
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onDownloadAllZip}
          disabled={imageCount === 0 || isExporting}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{isExporting ? 'Exporting…' : 'Download All ZIP'}</span>
        </button>
      </div>
    </header>
  );
};
