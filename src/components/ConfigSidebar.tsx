import React, { useRef } from 'react';
import {
  ImagePlus,
  RotateCcw,
  Trash2,
  Type,
  Layers,
  Undo2,
} from 'lucide-react';
import {
  ExportConfig,
  ExportFormat,
  WatermarkConfig,
  WatermarkMode,
  WatermarkOrientation,
  WatermarkPosition,
} from '../types/watermark';
import {
  FONT_OPTIONS,
  createStudioSampleLogoDataUrl,
  orientationToDefaultRotation,
} from '../utils/watermarkEngine';

interface ConfigSidebarProps {
  config: WatermarkConfig;
  exportConfig: ExportConfig;
  canUndo: boolean;
  onChangeConfig: (updater: (prev: WatermarkConfig) => WatermarkConfig) => void;
  onChangeExportConfig: (updater: (prev: ExportConfig) => ExportConfig) => void;
  onUndo: () => void;
  onReset: () => void;
}

const POSITION_GRID: { id: WatermarkPosition; label: string }[] = [
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-center', label: 'Top Center' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'middle-left', label: 'Middle Left' },
  { id: 'center', label: 'Center' },
  { id: 'middle-right', label: 'Middle Right' },
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-center', label: 'Bottom Center' },
  { id: 'bottom-right', label: 'Bottom Right' },
];

const COLOR_SWATCHES = [
  { label: 'White', value: '#ffffff' },
  { label: 'Ink Slate', value: '#0f172a' },
  { label: 'Cool Gray', value: '#64748b' },
  { label: 'Warm Amber', value: '#f59e0b' },
  { label: 'Studio Blue', value: '#2563eb' },
];

const ORIENTATIONS: { id: WatermarkOrientation; label: string }[] = [
  { id: 'horizontal', label: 'Horizontal' },
  { id: 'vertical', label: 'Vertical' },
  { id: 'diagonal', label: 'Diagonal' },
  { id: 'tiled', label: 'Tiled' },
];

export const ConfigSidebar: React.FC<ConfigSidebarProps> = ({
  config,
  exportConfig,
  canUndo,
  onChangeConfig,
  onChangeExportConfig,
  onUndo,
  onReset,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const result = reader.result;
        onChangeConfig((prev) => ({
          ...prev,
          logoDataUrl: result,
          logoName: file.name,
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUseSampleLogo = () => {
    const sampleUrl = createStudioSampleLogoDataUrl();
    onChangeConfig((prev) => ({
      ...prev,
      logoDataUrl: sampleUrl,
      logoName: 'studio-monogram.svg',
    }));
  };

  const showTextControls = config.mode === 'text' || config.mode === 'both';
  const showLogoControls = config.mode === 'logo' || config.mode === 'both';

  return (
    <aside className="w-full lg:w-[356px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 lg:h-[calc(100vh-4rem)] lg:sticky lg:top-16 overflow-y-auto">
      {/* Compact mobile/sidebar utility header */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          Watermark Controls
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo last setting change"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Reset watermark settings to defaults"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Section 1: Watermark Type & Content */}
      <section className="px-5 py-4 border-b border-slate-200 space-y-4">
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-2">
            Watermark Type
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'text', label: 'Text', icon: Type },
                { id: 'logo', label: 'Logo', icon: ImagePlus },
                { id: 'both', label: 'Both', icon: Layers },
              ] as { id: WatermarkMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map(({ id, label, icon: Icon }) => {
              const active = config.mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeConfig((prev) => ({ ...prev, mode: id }))}
                  className={`flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {showTextControls && (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="watermark-text-input"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Watermark Text
              </label>
              <input
                id="watermark-text-input"
                type="text"
                value={config.text}
                onChange={(e) =>
                  onChangeConfig((prev) => ({ ...prev, text: e.target.value }))
                }
                placeholder="© Your Name or Studio"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="watermark-font"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Font
                </label>
                <select
                  id="watermark-font"
                  value={config.fontFamily}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({ ...prev, fontFamily: e.target.value }))
                  }
                  className="w-full px-2.5 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {FONT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="watermark-weight"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Weight
                </label>
                <select
                  id="watermark-weight"
                  value={config.fontWeight}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      fontWeight: e.target.value as WatermarkConfig['fontWeight'],
                    }))
                  }
                  className="w-full px-2.5 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  <option value="400">Regular</option>
                  <option value="600">SemiBold</option>
                  <option value="700">Bold</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="watermark-color"
                  className="text-xs font-medium text-slate-700"
                >
                  Color
                </label>
                <input
                  id="watermark-color"
                  type="color"
                  value={config.textColor}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({ ...prev, textColor: e.target.value }))
                  }
                  className="w-7 h-7 p-0.5 bg-white border border-slate-300 rounded cursor-pointer"
                />
                <div className="flex items-center gap-1">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      title={swatch.label}
                      aria-label={`Set color ${swatch.label}`}
                      onClick={() =>
                        onChangeConfig((prev) => ({ ...prev, textColor: swatch.value }))
                      }
                      style={{ backgroundColor: swatch.value }}
                      className={`w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                        config.textColor.toLowerCase() === swatch.value
                          ? 'ring-2 ring-blue-600 ring-offset-1 border-slate-400'
                          : 'border-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.textShadow}
                onChange={(e) =>
                  onChangeConfig((prev) => ({ ...prev, textShadow: e.target.checked }))
                }
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Subtle contrast shadow</span>
            </label>
          </div>
        )}

        {showLogoControls && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">
                Logo Image (PNG / WebP / SVG)
              </span>
              {!config.logoDataUrl && (
                <button
                  type="button"
                  onClick={handleUseSampleLogo}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Use Sample Mark
                </button>
              )}
            </div>

            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/webp,image/svg+xml,image/jpeg"
              onChange={handleLogoUpload}
              className="hidden"
            />

            {config.logoDataUrl ? (
              <div className="flex items-center justify-between gap-3 p-2.5 border border-slate-200 rounded-lg bg-slate-50">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded border border-slate-200 bg-slate-700 flex items-center justify-center p-1 shrink-0">
                    <img
                      src={config.logoDataUrl}
                      alt="Uploaded watermark logo"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <span className="text-xs text-slate-700 truncate">
                    {config.logoName || 'Uploaded logo'}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        logoDataUrl: null,
                        logoName: null,
                      }))
                    }
                    aria-label="Remove watermark logo"
                    className="p-1.5 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="w-full py-3 px-4 border border-dashed border-slate-300 rounded-lg text-xs font-medium text-slate-600 hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50/40 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
                <span>Upload Transparent PNG Logo</span>
              </button>
            )}
          </div>
        )}

        {config.mode === 'both' && (
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              Logo & Text Lockup
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, bothLayout: 'horizontal' }))
                }
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  config.bothLayout === 'horizontal'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Side by Side
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, bothLayout: 'vertical' }))
                }
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  config.bothLayout === 'vertical'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Stacked
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Orientation & Placement */}
      <section className="px-5 py-4 border-b border-slate-200 space-y-4">
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-2">
            Orientation
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            {ORIENTATIONS.map(({ id, label }) => {
              const active = config.orientation === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      orientation: id,
                      rotation: orientationToDefaultRotation(id),
                    }))
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-700">
              Placement Grid
            </span>
            <span className="text-xs text-slate-500">
              {config.orientation === 'tiled'
                ? 'Full canvas repeat'
                : POSITION_GRID.find((p) => p.id === config.position)?.label}
            </span>
          </div>

          <div
            className={`grid grid-cols-3 gap-1.5 p-2 bg-slate-50 border border-slate-200 rounded-lg ${
              config.orientation === 'tiled' ? 'opacity-45 pointer-events-none' : ''
            }`}
          >
            {POSITION_GRID.map((pos) => {
              const active = config.position === pos.id && config.orientation !== 'tiled';
              return (
                <button
                  key={pos.id}
                  type="button"
                  aria-label={pos.label}
                  title={pos.label}
                  onClick={() =>
                    onChangeConfig((prev) => ({ ...prev, position: pos.id }))
                  }
                  className={`h-8 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-600'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-xs ${
                      active ? 'bg-white' : 'bg-current'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {config.orientation === 'tiled' && (
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="tile-spacing-slider" className="font-medium text-slate-700">
                Tile Spacing
              </label>
              <span className="font-mono tabular-nums text-slate-600">
                {config.tileSpacing}%
              </span>
            </div>
            <input
              id="tile-spacing-slider"
              type="range"
              min={15}
              max={90}
              step={1}
              value={config.tileSpacing}
              onChange={(e) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  tileSpacing: Number(e.target.value),
                }))
              }
              className="w-full studio-slider"
            />
          </div>
        )}
      </section>

      {/* Section 3: Appearance & Geometry */}
      <section className="px-5 py-4 border-b border-slate-200 space-y-3.5">
        <span className="block text-xs font-semibold text-slate-700">
          Size, Opacity & Angle
        </span>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="size-slider" className="font-medium text-slate-700">
              Size
            </label>
            <span className="font-mono tabular-nums text-slate-600">
              {config.size}%
            </span>
          </div>
          <input
            id="size-slider"
            type="range"
            min={5}
            max={60}
            step={1}
            value={config.size}
            onChange={(e) =>
              onChangeConfig((prev) => ({ ...prev, size: Number(e.target.value) }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="opacity-slider" className="font-medium text-slate-700">
              Opacity
            </label>
            <span className="font-mono tabular-nums text-slate-600">
              {config.opacity}%
            </span>
          </div>
          <input
            id="opacity-slider"
            type="range"
            min={5}
            max={100}
            step={1}
            value={config.opacity}
            onChange={(e) =>
              onChangeConfig((prev) => ({ ...prev, opacity: Number(e.target.value) }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="rotation-slider" className="font-medium text-slate-700">
              Rotation
            </label>
            <div className="flex items-center gap-2">
              <span className="font-mono tabular-nums text-slate-600">
                {config.rotation}°
              </span>
              {config.rotation !== 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({ ...prev, rotation: 0 }))
                  }
                  className="text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Zero
                </button>
              )}
            </div>
          </div>
          <input
            id="rotation-slider"
            type="range"
            min={-180}
            max={180}
            step={1}
            value={config.rotation}
            onChange={(e) =>
              onChangeConfig((prev) => ({
                ...prev,
                rotation: Number(e.target.value),
              }))
            }
            className="w-full studio-slider"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="margin-slider" className="font-medium text-slate-700">
              Edge Margin
            </label>
            <span className="font-mono tabular-nums text-slate-600">
              {config.margin}%
            </span>
          </div>
          <input
            id="margin-slider"
            type="range"
            min={0}
            max={20}
            step={1}
            value={config.margin}
            onChange={(e) =>
              onChangeConfig((prev) => ({ ...prev, margin: Number(e.target.value) }))
            }
            className="w-full studio-slider"
          />
        </div>
      </section>

      {/* Section 4: Export Options */}
      <section className="px-5 py-4 space-y-3.5">
        <span className="block text-xs font-semibold text-slate-700">
          Export & Naming
        </span>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="export-prefix"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Filename Prefix
            </label>
            <input
              id="export-prefix"
              type="text"
              value={exportConfig.filenamePrefix}
              onChange={(e) =>
                onChangeExportConfig((prev) => ({
                  ...prev,
                  filenamePrefix: e.target.value,
                }))
              }
              placeholder="e.g. web_"
              className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div>
            <label
              htmlFor="export-suffix"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Filename Suffix
            </label>
            <input
              id="export-suffix"
              type="text"
              value={exportConfig.filenameSuffix}
              onChange={(e) =>
                onChangeExportConfig((prev) => ({
                  ...prev,
                  filenameSuffix: e.target.value,
                }))
              }
              placeholder="_watermarked"
              className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 items-end">
          <div>
            <label
              htmlFor="export-format"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Output Format
            </label>
            <select
              id="export-format"
              value={exportConfig.format}
              onChange={(e) =>
                onChangeExportConfig((prev) => ({
                  ...prev,
                  format: e.target.value as ExportFormat,
                }))
              }
              className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              <option value="original">Keep Original</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG (Lossless)</option>
              <option value="image/webp">WebP</option>
            </select>
          </div>

          {exportConfig.format !== 'image/png' ? (
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="quality-slider" className="font-medium text-slate-700">
                  Quality
                </label>
                <span className="font-mono tabular-nums text-slate-600">
                  {Math.round(exportConfig.quality * 100)}%
                </span>
              </div>
              <input
                id="quality-slider"
                type="range"
                min={70}
                max={100}
                step={1}
                value={Math.round(exportConfig.quality * 100)}
                onChange={(e) =>
                  onChangeExportConfig((prev) => ({
                    ...prev,
                    quality: Number(e.target.value) / 100,
                  }))
                }
                className="w-full studio-slider"
              />
            </div>
          ) : (
            <div className="text-xs text-slate-500 pb-1.5">
              Lossless compression
            </div>
          )}
        </div>
      </section>
    </aside>
  );
};
