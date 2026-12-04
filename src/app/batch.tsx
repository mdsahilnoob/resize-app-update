import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ActionButton } from '@/components/action-button';
import { EmptyState } from '@/components/empty-state';
import { OptionChip } from '@/components/option-chip';
import { Screen } from '@/components/screen';
import { SectionCard } from '@/components/section-card';
import { TopBar } from '@/components/top-bar';
import { persistResult, pickImages, processImage, saveToGallery, shareFile } from '@/services/image-service';
import { useSettingsStore, FREE_BATCH_LIMIT } from '@/stores/settings-store';
import { colors, radius, spacing } from '@/theme';
import {
  FORMAT_LABEL,
  formatBytes,
  type BatchItem,
  type EditorMode,
  type OutputFormat,
  type PickedImage,
} from '@/types/image';

const modes: { label: string; value: EditorMode; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: 'Compress', value: 'compress', icon: 'trending-down-outline' },
  { label: 'Resize', value: 'resize', icon: 'resize-outline' },
  { label: 'Convert', value: 'convert', icon: 'swap-horizontal-outline' },
];

const longestSidePresets = [1920, 2560, 3840];

export default function BatchScreen() {
  const [sources, setSources] = useState<PickedImage[]>([]);
  const [items, setItems] = useState<BatchItem[]>([]);
  const [mode, setMode] = useState<EditorMode>('compress');
  const [format, setFormat] = useState<OutputFormat>('jpeg');
  const [quality, setQuality] = useState(80);
  const [longestSide, setLongestSide] = useState(2560);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState('');

  const isPro = useSettingsStore((state) => state.isPro);
  const batchDay = useSettingsStore((state) => state.batchDay);
  const batchRunsToday = useSettingsStore((state) => state.batchRunsToday);
  const recordBatchRun = useSettingsStore((state) => state.recordBatchRun);

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  const remaining = isPro
    ? Number.POSITIVE_INFINITY
    : batchDay === today
      ? Math.max(0, FREE_BATCH_LIMIT - batchRunsToday)
      : FREE_BATCH_LIMIT;

  async function choosePhotos() {
    try {
      const picked = await pickImages(true);
      if (!picked.length) return;
      setSources(picked);
      setItems(
        picked.map((source, index) => ({
          id: `${Date.now()}-${index}`,
          source,
          status: 'queued',
        })),
      );
    } catch (error) {
      Alert.alert('Could not select photos', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  async function startBatch() {
    if (!sources.length) return;
    if (remaining <= 0) {
      Alert.alert(
        'Free batch limit reached',
        'Free builds allow 3 batch runs per day. Resize Lab Pro removes this limit.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'See Pro', onPress: () => router.push('/pro') },
        ],
      );
      return;
    }

    setRunning(true);
    recordBatchRun();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);

    const nextItems: BatchItem[] = sources.map((source, index) => ({
      id: `${Date.now()}-${index}`,
      source,
      status: 'queued',
    }));
    setItems(nextItems);

    for (let index = 0; index < nextItems.length; index += 1) {
      const item = nextItems[index];
      setItems((current) =>
        current.map((entry) => (entry.id === item.id ? { ...entry, status: 'processing' } : entry)),
      );
      setProgress(`Processing ${index + 1} of ${nextItems.length}`);

      try {
        let targetWidth: number | undefined;
        let targetHeight: number | undefined;
        if (mode === 'resize') {
          const longest = Math.max(item.source.width, item.source.height);
          const scale = Math.min(1, longestSide / longest);
          targetWidth = Math.max(1, Math.round(item.source.width * scale));
          targetHeight = Math.max(1, Math.round(item.source.height * scale));
        }

        const processed = await processImage({
          uri: item.source.uri,
          mode,
          format,
          quality,
          longestSide: mode === 'compress' ? longestSide : undefined,
          targetWidth,
          targetHeight,
          fitMode: 'stretch',
        });
        const persisted = await persistResult(processed, 'batch');
        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id ? { ...entry, status: 'done', result: persisted } : entry,
          ),
        );
      } catch (error) {
        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  status: 'failed',
                  error: error instanceof Error ? error.message : 'Processing failed',
                }
              : entry,
          ),
        );
      }
    }

    setProgress('');
    setRunning(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  }

  async function saveAll() {
    const done = items.filter((item) => item.status === 'done' && item.result);
    if (!done.length) return;
    try {
      for (const item of done) {
        if (item.result) await saveToGallery(item.result.uri);
      }
      Alert.alert('Saved', `${done.length} image${done.length === 1 ? '' : 's'} saved to your gallery.`);
    } catch (error) {
      Alert.alert('Could not save all', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  async function shareItem(item: BatchItem) {
    if (!item.result) return;
    try {
      await shareFile(item.result.uri, item.result.format);
    } catch (error) {
      Alert.alert('Could not share', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  const doneCount = items.filter((item) => item.status === 'done').length;
  const failedCount = items.filter((item) => item.status === 'failed').length;
  const totalInput = items.reduce((sum, item) => sum + (item.source.fileSize ?? 0), 0);
  const totalOutput = items.reduce((sum, item) => sum + (item.result?.bytes ?? 0), 0);

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <TopBar title="Batch" subtitle="Process many photos at once" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.limitCard}>
          <View style={styles.limitIcon}>
            <Ionicons name="layers-outline" size={20} color={colors.brandDark} />
          </View>
          <View style={styles.limitText}>
            <Text style={styles.limitTitle}>
              {Number.isFinite(remaining) ? `${remaining} free batch run${remaining === 1 ? '' : 's'} left today` : 'Unlimited batch runs'}
            </Text>
            <Text style={styles.limitBody}>
              Free builds allow 3 runs per day. Each run can contain multiple photos.
            </Text>
          </View>
        </View>

        <ActionButton label={sources.length ? 'Change selection' : 'Select photos'} onPress={choosePhotos} />

        {sources.length === 0 ? (
          <EmptyState
            icon="layers-outline"
            title="Select photos for a batch"
            message="Pick multiple images, choose one set of settings, then process them all locally."
          />
        ) : (
          <>
            <SectionCard title="Settings" subtitle="Applied to every photo in this batch.">
              <Text style={styles.label}>Action</Text>
              <View style={styles.chipRow}>
                {modes.map((entry) => (
                  <OptionChip
                    key={entry.value}
                    label={entry.label}
                    selected={mode === entry.value}
                    onPress={() => setMode(entry.value)}
                  />
                ))}
              </View>
              {mode !== 'convert' ? (
                <>
                  <Text style={styles.label}>Longest side</Text>
                  <View style={styles.chipRow}>
                    {longestSidePresets.map((value) => (
                      <OptionChip
                        key={value}
                        label={`${value} px`}
                        selected={longestSide === value}
                        onPress={() => setLongestSide(value)}
                      />
                    ))}
                  </View>
                </>
              ) : null}
              <Text style={styles.label}>Format</Text>
              <View style={styles.chipRow}>
                {(['jpeg', 'png', 'webp'] as OutputFormat[]).map((value) => (
                  <OptionChip
                    key={value}
                    label={FORMAT_LABEL[value]}
                    selected={format === value}
                    onPress={() => setFormat(value)}
                  />
                ))}
              </View>
              {format !== 'png' ? (
                <>
                  <Text style={styles.label}>Quality</Text>
                  <View style={styles.chipRow}>
                    {[65, 75, 80, 90].map((value) => (
                      <OptionChip
                        key={value}
                        label={`${value}%`}
                        selected={quality === value}
                        onPress={() => setQuality(value)}
                      />
                    ))}
                  </View>
                </>
              ) : null}
            </SectionCard>

            <SectionCard
              title={`${sources.length} photo${sources.length === 1 ? '' : 's'} selected`}
              subtitle={`${formatBytes(totalInput)} total input`}>
              <View style={styles.sourceList}>
                {items.map((item) => (
                  <View key={item.id} style={styles.sourceRow}>
                    <View style={styles.sourceThumb}>
                      <Ionicons name="image" size={20} color={colors.brandDark} />
                    </View>
                    <View style={styles.sourceMeta}>
                      <Text style={styles.sourceName} numberOfLines={1}>
                        {item.source.fileName ?? 'Image'}
                      </Text>
                      <Text style={styles.sourceSub}>
                        {item.source.width} × {item.source.height} · {formatBytes(item.source.fileSize)}
                      </Text>
                    </View>
                    {item.status === 'done' ? (
                      <View style={styles.statusDone}>
                        <Ionicons name="checkmark" size={14} color={colors.success} />
                      </View>
                    ) : item.status === 'failed' ? (
                      <View style={styles.statusFailed}>
                        <Ionicons name="alert" size={14} color={colors.danger} />
                      </View>
                    ) : item.status === 'processing' ? (
                      <Ionicons name="sync" size={16} color={colors.resize} />
                    ) : (
                      <Text style={styles.queued}>Queued</Text>
                    )}
                  </View>
                ))}
              </View>
              {progress ? <Text style={styles.progress}>{progress}</Text> : null}
              <ActionButton
                label={running ? 'Processing…' : 'Start batch'}
                onPress={startBatch}
                loading={running}
                disabled={!sources.length}
              />
            </SectionCard>

            {doneCount > 0 ? (
              <SectionCard
                title="Batch result"
                subtitle={`${doneCount} done${failedCount ? ` · ${failedCount} failed` : ''} · ${formatBytes(totalOutput)} output`}>
                <View style={styles.resultSummary}>
                  <Text style={styles.resultBig}>{formatBytes(totalInput)}</Text>
                  <Ionicons name="arrow-forward" size={16} color={colors.muted} />
                  <Text style={styles.resultBig}>{formatBytes(totalOutput)}</Text>
                </View>
                {items
                  .filter((item) => item.status === 'done' && item.result)
                  .map((item) => (
                    <View key={item.id} style={styles.resultRow}>
                      <View style={styles.resultMeta}>
                        <Text style={styles.sourceName} numberOfLines={1}>
                          {item.source.fileName ?? 'Image'}
                        </Text>
                        <Text style={styles.sourceSub}>
                          {item.result?.width} × {item.result?.height} · {formatBytes(item.result?.bytes)}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Share result"
                        onPress={() => shareItem(item)}
                        style={styles.shareButton}>
                        <Ionicons name="share-outline" size={17} color={colors.brandDark} />
                      </Pressable>
                    </View>
                  ))}
                <ActionButton label="Save all to Photos" onPress={saveAll} />
                <ActionButton
                  label="New batch"
                  variant="secondary"
                  onPress={() => {
                    setSources([]);
                    setItems([]);
                    setProgress('');
                  }}
                />
              </SectionCard>
            ) : null}
          </>
        )}

        <View style={styles.note}>
          <Ionicons name="information-circle-outline" size={16} color={colors.muted} />
          <Text style={styles.noteText}>
            Batch processing is sequential to keep memory use predictable. Keep the app open while a
            batch is running; this build does not yet use a foreground service.
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 60, gap: spacing.lg },
  limitCard: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
  },
  limitIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  limitText: { flex: 1, gap: 3 },
  limitTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  limitBody: { color: colors.inkSoft, fontSize: 11, lineHeight: 16 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '600', marginTop: spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  sourceList: { gap: spacing.sm },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  sourceThumb: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceMeta: { flex: 1, gap: 2 },
  sourceName: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  sourceSub: { color: colors.muted, fontSize: 10 },
  queued: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  statusDone: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusFailed: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: '#FDECEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progress: { color: colors.resize, fontSize: 12, fontWeight: '700' },
  resultSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  resultBig: { color: colors.ink, fontSize: 22, fontWeight: '900' },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  resultMeta: { flex: 1, gap: 2 },
  shareButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', paddingHorizontal: spacing.xs },
  noteText: { flex: 1, color: colors.muted, fontSize: 10, lineHeight: 15 },
});
