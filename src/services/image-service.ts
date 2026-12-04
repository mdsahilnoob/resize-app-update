import * as FileSystem from 'expo-file-system/legacy';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { Image, Platform } from 'react-native';

import type {
  OutputFormat,
  PickedImage,
  ProcessOptions,
  ProcessResult,
} from '@/types/image';
import { FORMAT_EXTENSION, FORMAT_MIME } from '@/types/image';

const CACHE_DIR = `${FileSystem.cacheDirectory}resize-lab/`;
const OUTPUT_DIR = `${FileSystem.documentDirectory}resize-lab/`;

async function ensureDir(uri: string) {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(uri, { intermediates: true });
  }
}

export async function getFileSize(uri: string): Promise<number> {
  try {
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists && 'size' in info ? info.size ?? 0 : 0;
  } catch {
    return 0;
  }
}

export function getImageSize(uri: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      (error) => reject(error),
    );
  });
}

async function toPickedImage(asset: {
  uri: string;
  width?: number;
  height?: number;
  fileName?: string | null;
  fileSize?: number;
  mimeType?: string | null;
}): Promise<PickedImage> {
  let width = asset.width ?? 0;
  let height = asset.height ?? 0;
  if (!width || !height) {
    const size = await getImageSize(asset.uri);
    width = size.width;
    height = size.height;
  }
  const fileSize = asset.fileSize && asset.fileSize > 0 ? asset.fileSize : await getFileSize(asset.uri);
  return {
    uri: asset.uri,
    width,
    height,
    fileName: asset.fileName ?? asset.uri.split('/').pop() ?? 'image',
    fileSize,
    mimeType: asset.mimeType,
  };
}

export async function pickImages(multiple = false): Promise<PickedImage[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: multiple,
    selectionLimit: multiple ? 0 : 1,
    allowsEditing: false,
    quality: 1,
    exif: false,
  });

  if (result.canceled) return [];
  return Promise.all(result.assets.map((asset) => toPickedImage(asset)));
}


export async function copyIncomingToCache(uri: string): Promise<string> {
  await ensureDir(CACHE_DIR);
  const extension = uri.split('.').pop()?.split('?')[0]?.toLowerCase();
  const safeExtension = extension && extension.length <= 5 ? extension : 'jpg';
  const destination = `${CACHE_DIR}incoming-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${safeExtension}`;
  try {
    await FileSystem.copyAsync({ from: uri, to: destination });
    return destination;
  } catch {
    return uri;
  }
}

function saveFormat(format: OutputFormat): SaveFormat {
  switch (format) {
    case 'png':
      return SaveFormat.PNG;
    case 'webp':
      return SaveFormat.WEBP;
    default:
      return SaveFormat.JPEG;
  }
}

function targetDimensions(
  sourceWidth: number,
  sourceHeight: number,
  options: ProcessOptions,
): { width: number; height: number } | null {
  if (options.mode === 'resize' && options.targetWidth && options.targetHeight) {
    return { width: Math.round(options.targetWidth), height: Math.round(options.targetHeight) };
  }

  if (options.mode === 'compress' && options.longestSide && options.longestSide > 0) {
    const longest = Math.max(sourceWidth, sourceHeight);
    if (longest <= options.longestSide) return null;
    const scale = options.longestSide / longest;
    return {
      width: Math.max(1, Math.round(sourceWidth * scale)),
      height: Math.max(1, Math.round(sourceHeight * scale)),
    };
  }

  return null;
}

async function renderResult(
  options: ProcessOptions,
  dimensions: { width: number; height: number } | null,
  quality: number,
): Promise<{ uri: string; width: number; height: number }> {
  const loadOptions = dimensions
    ? {
        maxWidth: Math.max(512, dimensions.width) * 2,
        maxHeight: Math.max(512, dimensions.height) * 2,
      }
    : options.mode === 'compress' && options.targetSizeBytes
      ? { maxWidth: 4096, maxHeight: 4096 }
      : undefined;
  const context = ImageManipulator.manipulate(options.uri, loadOptions);
  if (dimensions && options.mode === 'resize' && options.fitMode === 'crop') {
    const source = await getImageSize(options.uri);
    const sourceAspect = source.width / source.height;
    const targetAspect = dimensions.width / dimensions.height;
    if (sourceAspect > targetAspect) {
      const cropWidth = Math.max(1, Math.round(source.height * targetAspect));
      context.crop({
        originX: Math.max(0, Math.round((source.width - cropWidth) / 2)),
        originY: 0,
        width: cropWidth,
        height: source.height,
      });
    } else {
      const cropHeight = Math.max(1, Math.round(source.width / targetAspect));
      context.crop({
        originX: 0,
        originY: Math.max(0, Math.round((source.height - cropHeight) / 2)),
        width: source.width,
        height: cropHeight,
      });
    }
  }

  if (dimensions) {
    context.resize({ width: dimensions.width, height: dimensions.height });
  }

  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    format: saveFormat(options.format),
    compress: Math.min(1, Math.max(0.01, quality)),
  });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

async function encodeAtQuality(
  options: ProcessOptions,
  dimensions: { width: number; height: number } | null,
  quality: number,
): Promise<ProcessResult> {
  const rendered = await renderResult(options, dimensions, quality);
  const bytes = await getFileSize(rendered.uri);
  return {
    uri: rendered.uri,
    width: rendered.width,
    height: rendered.height,
    bytes,
    format: options.format,
    quality: Math.round(quality * 100),
    targetMet: true,
  };
}

async function deleteIfTemp(uri: string) {
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // Best-effort cleanup.
  }
}

export async function processImage(options: ProcessOptions): Promise<ProcessResult> {
  await ensureDir(CACHE_DIR);

  const source = await getImageSize(options.uri);
  const dimensions = targetDimensions(source.width, source.height, options);
  if (
    dimensions &&
    (dimensions.width > 12000 ||
      dimensions.height > 12000 ||
      dimensions.width * dimensions.height > 40_000_000)
  ) {
    throw new Error(
      'This target is too large for the mobile JS pipeline. Choose a smaller width/height (under 12,000 px and 40 MP).',
    );
  }
  const baseQuality = Math.min(1, Math.max(0.01, options.quality / 100));

  if (
    options.mode === 'compress' &&
    options.targetSizeBytes &&
    options.targetSizeBytes > 0 &&
    options.format !== 'png'
  ) {
    return compressToTarget(options, dimensions, options.targetSizeBytes, {
      width: source.width,
      height: source.height,
    });
  }

  return encodeAtQuality(options, dimensions, baseQuality);
}

async function compressToTarget(
  options: ProcessOptions,
  dimensions: { width: number; height: number } | null,
  targetBytes: number,
  fallback: { width: number; height: number },
): Promise<ProcessResult> {
  let low = 0.08;
  let high = 1;
  let best: ProcessResult | null = null;

  for (let attempt = 0; attempt < 7; attempt += 1) {
    const quality = (low + high) / 2;
    const candidate = await encodeAtQuality(options, dimensions, quality);
    if (candidate.bytes <= targetBytes) {
      if (best) await deleteIfTemp(best.uri);
      best = candidate;
      low = quality;
    } else {
      high = quality;
      await deleteIfTemp(candidate.uri);
    }
  }

  if (best) {
    return { ...best, targetMet: true, targetBytes };
  }

  let scaled = dimensions ?? fallback;
  let last: ProcessResult | null = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    scaled = {
      width: Math.max(1, Math.round(scaled.width * 0.8)),
      height: Math.max(1, Math.round(scaled.height * 0.8)),
    };
    const candidate = await encodeAtQuality(options, scaled, 0.08);
    if (candidate.bytes <= targetBytes) {
      if (last) await deleteIfTemp(last.uri);
      return { ...candidate, targetMet: true, targetBytes };
    }
    if (last) await deleteIfTemp(last.uri);
    last = candidate;
  }

  return {
    ...(last ?? (await encodeAtQuality(options, scaled, 0.08))),
    targetMet: false,
    targetBytes,
  };
}

export async function persistResult(
  result: ProcessResult,
  prefix = 'result',
): Promise<ProcessResult> {
  await ensureDir(OUTPUT_DIR);
  const name = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${FORMAT_EXTENSION[result.format]}`;
  const destination = `${OUTPUT_DIR}${name}`;
  await FileSystem.copyAsync({ from: result.uri, to: destination });
  const bytes = await getFileSize(destination);
  if (result.uri !== destination) {
    await FileSystem.deleteAsync(result.uri, { idempotent: true }).catch(() => undefined);
  }
  return { ...result, uri: destination, bytes };
}

export async function saveToGallery(uri: string): Promise<void> {
  const needsLegacyPermission =
    Platform.OS === 'ios' || (Platform.OS === 'android' && Number(Platform.Version) < 30);
  if (needsLegacyPermission) {
    const permission = await MediaLibrary.requestPermissionsAsync(true, ['photo']);
    if (!permission.granted) {
      throw new Error('Gallery permission is required to save the image.');
    }
  }
  await MediaLibrary.Asset.create(uri);
}

export async function shareFile(uri: string, format: OutputFormat): Promise<void> {
  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(uri, {
    mimeType: FORMAT_MIME[format],
    dialogTitle: 'Share image',
  });
}

export async function saveFileAs(uri: string, format: OutputFormat): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 30) {
    await shareFile(uri, format);
    return true;
  }

  const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!permission.granted) return false;

  const mimeType = FORMAT_MIME[format];
  const fileName = `resize-lab-${Date.now()}`;
  const destination = await FileSystem.StorageAccessFramework.createFileAsync(
    permission.directoryUri,
    fileName,
    mimeType,
  );
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  await FileSystem.writeAsStringAsync(destination, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return true;
}

export function formatLabel(format: OutputFormat): string {
  return format === 'jpeg' ? 'JPG' : format.toUpperCase();
}

export async function deleteLocalFiles(uris: string[]): Promise<void> {
  await Promise.all(
    uris.map((uri) =>
      FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => undefined),
    ),
  );
}
