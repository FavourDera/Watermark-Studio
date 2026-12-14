export type WatermarkMode = 'text' | 'logo' | 'both';

export type WatermarkOrientation = 'horizontal' | 'vertical' | 'diagonal' | 'tiled';

export type WatermarkPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type ExportFormat = 'original' | 'image/jpeg' | 'image/png' | 'image/webp';

export interface WatermarkConfig {
  mode: WatermarkMode;
  text: string;
  fontFamily: string;
  fontWeight: '400' | '600' | '700';
  textColor: string;
  textShadow: boolean;
  logoDataUrl: string | null;
  logoName: string | null;
  bothLayout: 'horizontal' | 'vertical';
  orientation: WatermarkOrientation;
  position: WatermarkPosition;
  opacity: number; // 5 - 100
  size: number; // 5 - 60
  rotation: number; // -180 - 180
  margin: number; // 0 - 20 (% of shorter edge)
  tileSpacing: number; // 15 - 90
}

export interface ExportConfig {
  format: ExportFormat;
  quality: number; // 0.7 - 1.0
  filenamePrefix: string;
  filenameSuffix: string;
}

export interface WorkspaceImage {
  id: string;
  originalFileName: string;
  baseName: string;
  customOutputName: string | null;
  mimeType: string;
  fileSize: number;
  width: number;
  height: number;
  originalUrl: string;
  selected: boolean;
  isSample?: boolean;
}

export interface SamplePhotoAsset {
  id: string;
  fileName: string;
  url: string;
}
