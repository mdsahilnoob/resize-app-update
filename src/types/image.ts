export type EditorMode = 'compress' | 'resize' | 'convert';

export type OutputFormat = 'jpeg' | 'png' | 'webp';

export type UnsupportedFormat = 'bmp' | 'tiff';

export type FitMode = 'stretch' | 'crop';

export type SizeUnit = 'px' | 'percent';

export type PickedImage = {
  uri: string;
  width: number;
  height: number;
  fileName?: string | null;
  fileSize?: number;
  mimeType?: string | null;
};

export type ProcessOptions = {
  uri: string;
  mode: EditorMode;
  format: OutputFormat;
  quality: number; // 1..100
  longestSide?: number;
  targetWidth?: number;
  targetHeight?: number;
  fitMode: FitMode;
  targetSizeBytes?: number;
};

export type ProcessResult = {
  uri: string;
  width: number;
  height: number;
  bytes: number;
  format: OutputFormat;
  quality: number;
  targetMet: boolean;
  targetBytes?: number;
};

export type RecentItem = {
  id: string;
  uri: string;
  mode: EditorMode;
  format: OutputFormat;
  width: number;
  height: number;
  bytes: number;
  createdAt: number;
};

export type BatchItem = {
  id: string;
  source: PickedImage;
  status: 'queued' | 'processing' | 'done' | 'failed';
  result?: ProcessResult;
  error?: string;
};

export const FORMAT_LABEL: Record<OutputFormat, string> = {
  jpeg: 'JPEG',
  png: 'PNG',
  webp: 'WebP',
};

export const FORMAT_MIME: Record<OutputFormat, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export const FORMAT_EXTENSION: Record<OutputFormat, string> = {
  jpeg: 'jpg',
  png: 'png',
  webp: 'webp',
};

export function formatBytes(bytes?: number | null): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function percentSaved(inputBytes?: number | null, outputBytes?: number | null): number | null {
  if (!inputBytes || !outputBytes || outputBytes >= inputBytes) return null;
  return Math.round(((inputBytes - outputBytes) / inputBytes) * 100);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
