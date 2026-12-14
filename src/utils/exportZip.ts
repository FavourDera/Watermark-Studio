import JSZip from 'jszip';
import { ExportConfig, WatermarkConfig, WorkspaceImage } from '../types/watermark';
import { exportImageBlob, triggerBlobDownload } from './watermarkEngine';

export interface BatchExportProgress {
  completed: number;
  total: number;
  currentFileName: string;
}

function deduplicateFileName(fileName: string, usedNames: Set<string>): string {
  if (!usedNames.has(fileName)) {
    usedNames.add(fileName);
    return fileName;
  }
  const dotIdx = fileName.lastIndexOf('.');
  const base = dotIdx > 0 ? fileName.slice(0, dotIdx) : fileName;
  const ext = dotIdx > 0 ? fileName.slice(dotIdx) : '';
  let counter = 1;
  let candidate = `${base} (${counter})${ext}`;
  while (usedNames.has(candidate)) {
    counter += 1;
    candidate = `${base} (${counter})${ext}`;
  }
  usedNames.add(candidate);
  return candidate;
}

export async function downloadImagesAsZip(
  images: WorkspaceImage[],
  watermarkConfig: WatermarkConfig,
  exportConfig: ExportConfig,
  zipName: string,
  onProgress?: (progress: BatchExportProgress) => void
): Promise<void> {
  if (images.length === 0) return;

  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    onProgress?.({
      completed: i,
      total: images.length,
      currentFileName: img.originalFileName,
    });

    const { blob, fileName } = await exportImageBlob(img, watermarkConfig, exportConfig);
    const uniqueName = deduplicateFileName(fileName, usedNames);
    zip.file(uniqueName, blob);
  }

  onProgress?.({
    completed: images.length,
    total: images.length,
    currentFileName: 'Packaging ZIP archive…',
  });

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  triggerBlobDownload(zipBlob, zipName);
}
