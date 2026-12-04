import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { OutputFormat, RecentItem } from '@/types/image';

const FREE_BATCH_LIMIT = 3;
const MAX_RECENT = 12;

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
}

type SettingsState = {
  defaultFormat: OutputFormat;
  defaultQuality: number;
  onboardingComplete: boolean;
  isPro: boolean;
  recent: RecentItem[];
  batchDay: string;
  batchRunsToday: number;

  setDefaultFormat: (format: OutputFormat) => void;
  setDefaultQuality: (quality: number) => void;
  setOnboardingComplete: (complete: boolean) => void;
  setPro: (isPro: boolean) => void;
  addRecent: (item: RecentItem) => void;
  removeRecent: (id: string) => void;
  clearRecent: () => void;
  canRunBatch: () => boolean;
  batchRemaining: () => number;
  recordBatchRun: () => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      defaultFormat: 'jpeg',
      defaultQuality: 80,
      onboardingComplete: false,
      isPro: false,
      recent: [],
      batchDay: todayKey(),
      batchRunsToday: 0,

      setDefaultFormat: (defaultFormat) => set({ defaultFormat }),
      setDefaultQuality: (defaultQuality) => set({ defaultQuality }),
      setOnboardingComplete: (onboardingComplete) => set({ onboardingComplete }),
      setPro: (isPro) => set({ isPro }),

      addRecent: (item) =>
        set((state) => ({
          recent: [item, ...state.recent.filter((entry) => entry.uri !== item.uri)].slice(
            0,
            MAX_RECENT,
          ),
        })),

      removeRecent: (id) =>
        set((state) => ({ recent: state.recent.filter((entry) => entry.id !== id) })),

      clearRecent: () => set({ recent: [] }),

      canRunBatch: () => {
        const state = get();
        if (state.isPro) return true;
        const day = todayKey();
        return state.batchDay !== day || state.batchRunsToday < FREE_BATCH_LIMIT;
      },

      batchRemaining: () => {
        const state = get();
        if (state.isPro) return Number.POSITIVE_INFINITY;
        const day = todayKey();
        if (state.batchDay !== day) return FREE_BATCH_LIMIT;
        return Math.max(0, FREE_BATCH_LIMIT - state.batchRunsToday);
      },

      recordBatchRun: () => {
        const day = todayKey();
        const state = get();
        set({
          batchDay: day,
          batchRunsToday: state.batchDay === day ? state.batchRunsToday + 1 : 1,
        });
      },
    }),
    {
      name: 'resize-lab-settings-v1',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    },
  ),
);

export { FREE_BATCH_LIMIT };
