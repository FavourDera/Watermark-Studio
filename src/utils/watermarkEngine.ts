import {
  ExportConfig,
  SamplePhotoAsset,
  WatermarkConfig,
  WatermarkOrientation,
  WatermarkPosition,
  WorkspaceImage,
} from '../types/watermark';

export const DEFAULT_WATERMARK_CONFIG: WatermarkConfig = {
  mode: 'text',
  text: '© Studio Archive',
  fontFamily: '"Plus Jakarta Sans", sans-serif',
  fontWeight: '600',
  textColor: '#ffffff',
  textShadow: true,
  logoDataUrl: null,
  logoName: null,
  bothLayout: 'horizontal',
  orientation: 'horizontal',
  position: 'bottom-right',
  opacity: 75,
  size: 18,
  rotation: 0,
  margin: 4,
  tileSpacing: 40,
};

export const DEFAULT_EXPORT_CONFIG: ExportConfig = {
  format: 'original',
  quality: 0.92,
  filenamePrefix: '',
  filenameSuffix: '_watermarked',
};

export const FONT_OPTIONS = [
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", sans-serif' },
  { label: 'DM Sans', value: '"DM Sans", sans-serif' },
  { label: 'Playfair Display', value: '"Playfair Display", serif' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono", monospace' },
  { label: 'Georgia Serif', value: 'Georgia, serif' },
];

export const SAMPLE_PHOTOS: SamplePhotoAsset[] = [
  {
    id: 'sample-architecture',
    fileName: 'concrete_pavilion.jpg',
    url: '/src/assets/images/sample_architecture_1797264565086.jpg',
  },
  {
    id: 'sample-ceramic',
    fileName: 'stoneware_vessel.jpg',
    url: '/src/assets/images/sample_ceramic_vessel_1797264565507.jpg',
  },
  {
    id: 'sample-cliffs',
    fileName: 'atlantic_cliffs.jpg',
    url: '/src/assets/images/sample_coastal_cliffs_1797264565254.jpg',
  },
  {
    id: 'sample-botanical',
    fileName: 'olive_still_life.jpg',
    url: '/src/assets/images/sample_botanical_stilllife_1797264565457.jpg',
  },
];

export function createStudioSampleLogoDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" fill="none">
    <circle cx="120" cy="120" r="98" stroke="#FFFFFF" stroke-width="12"/>
    <circle cx="120" cy="120" r="56" stroke="#FFFFFF" stroke-width="8"/>
    <path d="M120 22V64M120 176V218M22 120H64M176 120H218" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/>
    <circle cx="120" cy="120" r="14" fill="#FFFFFF"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function orientationToDefaultRotation(orientation: WatermarkOrientation): number {
  switch (orientation) {
    case 'horizontal':
      return 0;
    case 'vertical':
      return -90;
    case 'diagonal':
      return -35;
    case 'tiled':
      return -30;
  }
}

const imageCache = new Map<string, HTMLImageElement>();

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (src.startsWith('data:') || src.startsWith('/src/')) {
        imageCache.set(src, img);
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

export function splitFileName(fileName: string): { baseName: string; ext: string } {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot <= 0) {
    return { baseName: fileName, ext: 'jpg' };
  }
  return {
    baseName: fileName.slice(0, lastDot),
    ext: fileName.slice(lastDot + 1).toLowerCase(),
  };
}

export function getTargetMimeAndExt(
  originalMime: string,
  format: ExportConfig['format']
): { mimeType: string; ext: string } {
  if (format === 'original') {
    if (originalMime === 'image/png') return { mimeType: 'image/png', ext: 'png' };
    if (originalMime === 'image/webp') return { mimeType: 'image/webp', ext: 'webp' };
    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }
  if (format === 'image/png') return { mimeType: 'image/png', ext: 'png' };
  if (format === 'image/webp') return { mimeType: 'image/webp', ext: 'webp' };
  return { mimeType: 'image/jpeg', ext: 'jpg' };
}

export function buildOutputFileName(
  image: WorkspaceImage,
  exportConfig: ExportConfig
): string {
  const { ext } = getTargetMimeAndExt(image.mimeType, exportConfig.format);
  const rawName = image.customOutputName?.trim()
    ? image.customOutputName.trim()
    : `${exportConfig.filenamePrefix}${image.baseName}${exportConfig.filenameSuffix}`;
  const cleanName = rawName.replace(/[\\/:*?"<>|]/g, '_').trim() || image.baseName;
  return `${cleanName}.${ext}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface StampMetrics {
  hasText: boolean;
  hasLogo: boolean;
  fontSize: number;
  textWidth: number;
  textHeight: number;
  logoWidth: number;
  logoHeight: number;
  gap: number;
  totalWidth: number;
  totalHeight: number;
}

function measureWatermarkStamp(
  ctx: CanvasRenderingContext2D,
  refDim: number,
  config: WatermarkConfig,
  logoImg: HTMLImageElement | null
): StampMetrics {
  const wantsText = config.mode === 'text' || config.mode === 'both';
  const wantsLogo = config.mode === 'logo' || config.mode === 'both';

  const trimmedText = config.text.trim();
  const hasText = wantsText && trimmedText.length > 0;
  const hasLogo = wantsLogo && logoImg !== null && logoImg.naturalWidth > 0;

  const scaleFactor = config.size / 100;
  const fontSize = Math.max(10, Math.round(scaleFactor * refDim * 0.24));

  let textWidth = 0;
  let textHeight = 0;
  if (hasText) {
    ctx.font = `${config.fontWeight} ${fontSize}px ${config.fontFamily}`;
    const metrics = ctx.measureText(trimmedText);
    textWidth = metrics.width;
    const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.78;
    const descent = metrics.actualBoundingBoxDescent || fontSize * 0.22;
    textHeight = ascent + descent;
  }

  let logoWidth = 0;
  let logoHeight = 0;
  if (hasLogo && logoImg) {
    const targetLongSide = Math.max(12, scaleFactor * refDim * 0.65);
    const aspect = logoImg.naturalWidth / logoImg.naturalHeight;
    if (aspect >= 1) {
      logoWidth = targetLongSide;
      logoHeight = targetLongSide / aspect;
    } else {
      logoHeight = targetLongSide;
      logoWidth = targetLongSide * aspect;
    }
  }

  const gap = hasText && hasLogo ? Math.max(4, fontSize * 0.38) : 0;

  let totalWidth = 0;
  let totalHeight = 0;
  if (hasText && hasLogo) {
    if (config.bothLayout === 'horizontal') {
      totalWidth = logoWidth + gap + textWidth;
      totalHeight = Math.max(logoHeight, textHeight);
    } else {
      totalWidth = Math.max(logoWidth, textWidth);
      totalHeight = logoHeight + gap + textHeight;
    }
  } else if (hasText) {
    totalWidth = textWidth;
    totalHeight = textHeight;
  } else if (hasLogo) {
    totalWidth = logoWidth;
    totalHeight = logoHeight;
  }

  return {
    hasText,
    hasLogo,
    fontSize,
    textWidth,
    textHeight,
    logoWidth,
    logoHeight,
    gap,
    totalWidth,
    totalHeight,
  };
}

function drawStampAtOrigin(
  ctx: CanvasRenderingContext2D,
  stamp: StampMetrics,
  config: WatermarkConfig,
  logoImg: HTMLImageElement | null
): void {
  const { hasText, hasLogo, fontSize, textWidth, logoWidth, logoHeight, gap, totalWidth, totalHeight } =
    stamp;

  if (!hasText && !hasLogo) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, config.opacity / 100));

  if (config.textShadow) {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
    ctx.shadowBlur = Math.max(2, fontSize * 0.14);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(1, fontSize * 0.05);
  } else {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
  }

  if (hasText && hasLogo && logoImg) {
    if (config.bothLayout === 'horizontal') {
      const startX = -totalWidth / 2;
      ctx.drawImage(logoImg, startX, -logoHeight / 2, logoWidth, logoHeight);

      ctx.font = `${config.fontWeight} ${fontSize}px ${config.fontFamily}`;
      ctx.fillStyle = config.textColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(config.text.trim(), startX + logoWidth + gap, 0);
    } else {
      const startY = -totalHeight / 2;
      ctx.drawImage(logoImg, -logoWidth / 2, startY, logoWidth, logoHeight);

      ctx.font = `${config.fontWeight} ${fontSize}px ${config.fontFamily}`;
      ctx.fillStyle = config.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        config.text.trim(),
        0,
        startY + logoHeight + gap + (totalHeight - logoHeight - gap) / 2
      );
    }
  } else if (hasLogo && logoImg) {
    ctx.drawImage(logoImg, -logoWidth / 2, -logoHeight / 2, logoWidth, logoHeight);
  } else if (hasText) {
    ctx.font = `${config.fontWeight} ${fontSize}px ${config.fontFamily}`;
    ctx.fillStyle = config.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Prevent sub-pixel drift by centering cleanly
    void textWidth;
    ctx.fillText(config.text.trim(), 0, 0);
  }

  ctx.restore();
}

function getAnchorCoordinates(
  position: WatermarkPosition,
  canvasWidth: number,
  canvasHeight: number,
  rotW: number,
  rotH: number,
  marginPx: number
): { x: number; y: number } {
  const halfW = rotW / 2;
  const halfH = rotH / 2;

  let x = canvasWidth / 2;
  let y = canvasHeight / 2;

  if (position.endsWith('left')) {
    x = marginPx + halfW;
  } else if (position.endsWith('right')) {
    x = canvasWidth - marginPx - halfW;
  }

  if (position.startsWith('top')) {
    y = marginPx + halfH;
  } else if (position.startsWith('bottom')) {
    y = canvasHeight - marginPx - halfH;
  }

  return { x, y };
}

export function drawWatermarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: WatermarkConfig,
  logoImg: HTMLImageElement | null
): void {
  const refDim = Math.min(width, height);
  const stamp = measureWatermarkStamp(ctx, refDim, config, logoImg);

  if (!stamp.hasText && !stamp.hasLogo) {
    return;
  }

  const angleRad = (config.rotation * Math.PI) / 180;
  const marginPx = (config.margin / 100) * refDim;

  if (config.orientation === 'tiled') {
    ctx.save();
    if (marginPx > 0) {
      ctx.beginPath();
      ctx.rect(marginPx, marginPx, Math.max(1, width - marginPx * 2), Math.max(1, height - marginPx * 2));
      ctx.clip();
    }

    const gapPx = (config.tileSpacing / 100) * refDim * 0.75;
    const stepX = Math.max(stamp.totalWidth + gapPx, 40);
    const stepY = Math.max(stamp.totalHeight + gapPx, 40);
    const diag = Math.hypot(width, height);
    const cols = Math.ceil(diag / stepX) + 2;
    const rows = Math.ceil(diag / stepY) + 2;

    ctx.translate(width / 2, height / 2);
    ctx.rotate(angleRad);

    for (let r = -rows; r <= rows; r++) {
      const staggerX = Math.abs(r) % 2 === 1 ? stepX * 0.5 : 0;
      for (let c = -cols; c <= cols; c++) {
        ctx.save();
        ctx.translate(c * stepX + staggerX, r * stepY);
        drawStampAtOrigin(ctx, stamp, config, logoImg);
        ctx.restore();
      }
    }

    ctx.restore();
    return;
  }

  const cos = Math.abs(Math.cos(angleRad));
  const sin = Math.abs(Math.sin(angleRad));
  const rotW = stamp.totalWidth * cos + stamp.totalHeight * sin;
  const rotH = stamp.totalWidth * sin + stamp.totalHeight * cos;

  const { x, y } = getAnchorCoordinates(config.position, width, height, rotW, rotH, marginPx);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  drawStampAtOrigin(ctx, stamp, config, logoImg);
  ctx.restore();
}

export async function renderImageToCanvas(
  sourceUrl: string,
  config: WatermarkConfig,
  options?: { maxDimension?: number; applyWatermark?: boolean }
): Promise<HTMLCanvasElement> {
  const baseImg = await loadImageElement(sourceUrl);
  let targetW = baseImg.naturalWidth;
  let targetH = baseImg.naturalHeight;

  if (options?.maxDimension && Math.max(targetW, targetH) > options.maxDimension) {
    const ratio = options.maxDimension / Math.max(targetW, targetH);
    targetW = Math.max(1, Math.round(targetW * ratio));
    targetH = Math.max(1, Math.round(targetH * ratio));
  }

  let logoImg: HTMLImageElement | null = null;
  if ((config.mode === 'logo' || config.mode === 'both') && config.logoDataUrl) {
    try {
      logoImg = await loadImageElement(config.logoDataUrl);
    } catch {
      logoImg = null;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(baseImg, 0, 0, targetW, targetH);

  if (options?.applyWatermark !== false) {
    drawWatermarkOnCanvas(ctx, targetW, targetH, config, logoImg);
  }

  return canvas;
}

export async function exportImageBlob(
  image: WorkspaceImage,
  watermarkConfig: WatermarkConfig,
  exportConfig: ExportConfig
): Promise<{ blob: Blob; fileName: string }> {
  const canvas = await renderImageToCanvas(image.originalUrl, watermarkConfig, {
    applyWatermark: true,
  });

  const { mimeType } = getTargetMimeAndExt(image.mimeType, exportConfig.format);
  const quality = mimeType === 'image/png' ? undefined : exportConfig.quality;

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error(`Failed to encode ${image.originalFileName}`));
        }
      },
      mimeType,
      quality
    );
  });

  return {
    blob,
    fileName: buildOutputFileName(image, exportConfig),
  };
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
