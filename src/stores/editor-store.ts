import { create } from 'zustand';

import type { EditorMode, FitMode, OutputFormat, PickedImage, ProcessResult } from '@/types/image';
import { clamp } from '@/types/image';

type EditorState = {
  mode: EditorMode;
  image: PickedImage | null;
  format: OutputFormat;
  quality: number;
  longestSide: number;
  targetEnabled: boolean;
  targetBytes: number;
  width: number;
  height: number;
  lockAspect: boolean;
  fitMode: FitMode;
  unit: 'px' | 'percent';
  percent: number;
  processing: boolean;
  result: ProcessResult | null;
  error: string | null;

  setMode: (mode: EditorMode) => void;
  setImage: (image: PickedImage | null) => void;
  setFormat: (format: OutputFormat) => void;
  setQuality: (quality: number) => void;
  setLongestSide: (longestSide: number) => void;
  setTargetEnabled: (enabled: boolean) => void;
  setTargetBytes: (bytes: number) => void;
  setWidth: (width: number) => void;
  setHeight: (height: number) => void;
  setLockAspect: (locked: boolean) => void;
  setFitMode: (fitMode: FitMode) => void;
  setUnit: (unit: 'px' | 'percent') => void;
  setPercent: (percent: number) => void;
  setProcessing: (processing: boolean) => void;
  setResult: (result: ProcessResult | null) => void;
  setError: (error: string | null) => void;
  reset: () => void;
};

export const useEditorStore = create<EditorState>((set, get) => ({
  mode: 'compress',
  image: null,
  format: 'jpeg',
  quality: 80,
  longestSide: 2560,
  targetEnabled: false,
  targetBytes: 100 * 1024,
  width: 0,
  height: 0,
  lockAspect: true,
  fitMode: 'stretch',
  unit: 'px',
  percent: 100,
  processing: false,
  result: null,
  error: null,

  setMode: (mode) => set({ mode, result: null, error: null }),
  setImage: (image) =>
    set({
      image,
      width: image?.width ?? 0,
      height: image?.height ?? 0,
      percent: 100,
      result: null,
      error: null,
    }),
  setFormat: (format) => set({ format, result: null }),
  setQuality: (quality) => set({ quality: clamp(Math.round(quality), 1, 100), result: null }),
  setLongestSide: (longestSide) =>
    set({ longestSide: Math.max(0, Math.round(longestSide)), result: null }),
  setTargetEnabled: (targetEnabled) => set({ targetEnabled, result: null }),
  setTargetBytes: (targetBytes) =>
    set({ targetBytes: Math.max(1, Math.round(targetBytes)), result: null }),
  setWidth: (width) => {
    const { lockAspect, image, height } = get();
    const nextWidth = Math.max(1, Math.round(width));
    if (lockAspect && image && image.width > 0) {
      set({
        width: nextWidth,
        height: Math.max(1, Math.round((nextWidth * image.height) / image.width)),
        result: null,
      });
      return;
    }
    set({ width: nextWidth, height: Math.max(1, height), result: null });
  },
  setHeight: (height) => {
    const { lockAspect, image, width } = get();
    const nextHeight = Math.max(1, Math.round(height));
    if (lockAspect && image && image.height > 0) {
      set({
        width: Math.max(1, Math.round((nextHeight * image.width) / image.height)),
        height: nextHeight,
        result: null,
      });
      return;
    }
    set({ width: Math.max(1, width), height: nextHeight, result: null });
  },
  setLockAspect: (lockAspect) => set({ lockAspect }),
  setFitMode: (fitMode) => set({ fitMode, result: null }),
  setUnit: (unit) => set({ unit, result: null }),
  setPercent: (percent) => set({ percent: clamp(Math.round(percent), 1, 400), result: null }),
  setProcessing: (processing) => set({ processing }),
  setResult: (result) => set({ result }),
  setError: (error) => set({ error }),
  reset: () =>
    set({
      image: null,
      width: 0,
      height: 0,
      percent: 100,
      result: null,
      error: null,
      processing: false,
      targetEnabled: false,
    }),
}));
