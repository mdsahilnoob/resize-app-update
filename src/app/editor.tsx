import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { ActionButton } from '@/components/action-button';
import { ImagePanel } from '@/components/image-panel';
import { NumberField } from '@/components/number-field';
import { OptionChip } from '@/components/option-chip';
import { Screen } from '@/components/screen';
import { SectionCard } from '@/components/section-card';
import { SizeDelta } from '@/components/size-delta';
import { TopBar } from '@/components/top-bar';
import {
  persistResult,
  pickImages,
  processImage,
  saveFileAs,
  saveToGallery,
  shareFile,
} from '@/services/image-service';
import { useEditorStore } from '@/stores/editor-store';
import { useSettingsStore } from '@/stores/settings-store';
import { colors, radius, spacing } from '@/theme';
import {
  FORMAT_LABEL,
  clamp,
  formatBytes,
  type EditorMode,
  type OutputFormat,
} from '@/types/image';

const qualityOptions = [50, 65, 75, 80, 85, 95];
const targetPresets = [
  { label: '100 KB', bytes: 100 * 1024 },
  { label: '250 KB', bytes: 250 * 1024 },
  { label: '500 KB', bytes: 500 * 1024 },
  { label: '1 MB', bytes: 1024 * 1024 },
];

const longestSidePresets = [
  { label: 'Original', value: 0 },
  { label: '3840', value: 3840 },
  { label: '2560', value: 2560 },
  { label: '1920', value: 1920 },
];

const resizePresets = [
  { label: '1080', width: 1080 },
  { label: '1920', width: 1920 },
  { label: '50%', percent: 50 },
];

const titles: Record<EditorMode, string> = {
  compress: 'Compress',
  resize: 'Resize',
  convert: 'Convert',
};

function modeFromParam(value: string | string[] | undefined): EditorMode {
  const mode = Array.isArray(value) ? value[0] : value;
  return mode === 'resize' || mode === 'convert' ? mode : 'compress';
}

export default function EditorScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = modeFromParam(params.mode);

  const image = useEditorStore((state) => state.image);
  const format = useEditorStore((state) => state.format);
  const quality = useEditorStore((state) => state.quality);
  const longestSide = useEditorStore((state) => state.longestSide);
  const targetEnabled = useEditorStore((state) => state.targetEnabled);
  const targetBytes = useEditorStore((state) => state.targetBytes);
  const width = useEditorStore((state) => state.width);
  const height = useEditorStore((state) => state.height);
  const lockAspect = useEditorStore((state) => state.lockAspect);
  const fitMode = useEditorStore((state) => state.fitMode);
  const unit = useEditorStore((state) => state.unit);
  const percent = useEditorStore((state) => state.percent);
  const processing = useEditorStore((state) => state.processing);
  const result = useEditorStore((state) => state.result);

  const setMode = useEditorStore((state) => state.setMode);
  const setImage = useEditorStore((state) => state.setImage);
  const setFormat = useEditorStore((state) => state.setFormat);
  const setQuality = useEditorStore((state) => state.setQuality);
  const setLongestSide = useEditorStore((state) => state.setLongestSide);
  const setTargetEnabled = useEditorStore((state) => state.setTargetEnabled);
  const setTargetBytes = useEditorStore((state) => state.setTargetBytes);
  const setWidth = useEditorStore((state) => state.setWidth);
  const setHeight = useEditorStore((state) => state.setHeight);
  const setLockAspect = useEditorStore((state) => state.setLockAspect);
  const setFitMode = useEditorStore((state) => state.setFitMode);
  const setUnit = useEditorStore((state) => state.setUnit);
  const setPercent = useEditorStore((state) => state.setPercent);
  const setProcessing = useEditorStore((state) => state.setProcessing);
  const setResult = useEditorStore((state) => state.setResult);
  const reset = useEditorStore((state) => state.reset);
  const addRecent = useSettingsStore((state) => state.addRecent);
  const defaultFormat = useSettingsStore((state) => state.defaultFormat);
  const defaultQuality = useSettingsStore((state) => state.defaultQuality);

  useEffect(() => {
    setMode(mode);
  }, [mode, setMode]);

  async function choosePhoto() {
    try {
      const images = await pickImages(false);
      if (!images.length) return;
      setImage(images[0]);
      setFormat(defaultFormat);
      setQuality(defaultQuality);
    } catch (error) {
      Alert.alert('Could not open image', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  function updateWidth(text: string) {
    const numeric = Number(text);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    setWidth(numeric);
  }

  function updateHeight(text: string) {
    const numeric = Number(text);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    setHeight(numeric);
  }

  function applyDimensions(nextWidth: number, nextHeight: number) {
    setWidth(nextWidth);
    setHeight(nextHeight);
  }

  function updateTargetKb(text: string) {
    const numeric = Number(text);
    if (Number.isFinite(numeric) && numeric > 0) {
      setTargetBytes(Math.round(numeric * 1024));
    }
  }

  async function runProcess() {
    if (!image) return;
    setProcessing(true);
    try {
      let targetWidth: number | undefined;
      let targetHeight: number | undefined;

      if (mode === 'resize') {
        if (unit === 'percent') {
          const percentValue = clamp(percent, 1, 400);
          targetWidth = Math.max(1, Math.round((image.width * percentValue) / 100));
          targetHeight = Math.max(1, Math.round((image.height * percentValue) / 100));
        } else {
          targetWidth = Math.max(1, Math.round(width || image.width));
          targetHeight = Math.max(1, Math.round(height || image.height));
        }
      }

      const processed = await processImage({
        uri: image.uri,
        mode,
        format,
        quality,
        longestSide: mode === 'compress' ? longestSide : undefined,
        targetWidth,
        targetHeight,
        fitMode,
        targetSizeBytes:
          mode === 'compress' && targetEnabled && format !== 'png' ? targetBytes : undefined,
      });

      const persisted = await persistResult(processed, mode);
      addRecent({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        uri: persisted.uri,
        mode,
        format: persisted.format,
        width: persisted.width,
        height: persisted.height,
        bytes: persisted.bytes,
        createdAt: Date.now(),
      });
      setResult(persisted);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch (error) {
      Alert.alert('Could not process image', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setProcessing(false);
    }
  }

  async function onSaveToPhotos() {
    if (!result) return;
    try {
      await saveToGallery(result.uri);
      Alert.alert('Saved', 'The image was saved to your gallery.');
    } catch (error) {
      Alert.alert('Could not save', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  async function onShare() {
    if (!result) return;
    try {
      await shareFile(result.uri, result.format);
    } catch (error) {
      Alert.alert('Could not share', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  async function onSaveAs() {
    if (!result) return;
    try {
      const saved = await saveFileAs(result.uri, result.format);
      if (saved) Alert.alert('Saved', 'The image was saved to the selected folder.');
    } catch (error) {
      Alert.alert('Could not save', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  const originalLabel = image ? `${image.width} × ${image.height}` : undefined;
  const resultLabel = result ? `${result.width} × ${result.height}` : undefined;

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <TopBar
        title={titles[mode]}
        subtitle={image ? `${image.width} × ${image.height}` : 'Choose a photo'}
        right={
          image ? (
            <Pressable accessibilityRole="button" onPress={choosePhoto} hitSlop={8}>
              <Text style={styles.changePhoto}>Change</Text>
            </Pressable>
          ) : null
        }
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ImagePanel uri={image?.uri} width={image?.width} height={image?.height} onPress={choosePhoto} />

        {image ? (
          <>
            <SizeDelta
              inputBytes={image.fileSize}
              outputBytes={result?.bytes}
              inputLabel={formatBytes(image.fileSize)}
              outputLabel={result ? formatBytes(result.bytes) : 'Preview'}
            />

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Original</Text>
                <Text style={styles.metaValue}>{originalLabel}</Text>
              </View>
              <Ionicons name="arrow-forward" size={16} color={colors.muted} />
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Result</Text>
                <Text style={styles.metaValue}>
                  {resultLabel ?? (mode === 'resize' && unit === 'percent' ? `${percent}%` : 'Preview')}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Format</Text>
                <Text style={styles.metaValue}>{FORMAT_LABEL[format]}</Text>
              </View>
            </View>

            {mode === 'compress' ? (
              <SectionCard title="Compression" subtitle="Choose a preset or fine-tune the output.">
                <Text style={styles.label}>Longest side</Text>
                <View style={styles.chipRow}>
                  {longestSidePresets.map((preset) => (
                    <OptionChip
                      key={preset.label}
                      label={preset.label}
                      selected={longestSide === preset.value}
                      onPress={() => setLongestSide(preset.value)}
                    />
                  ))}
                </View>
                <View style={styles.switchRow}>
                  <View style={styles.switchText}>
                    <Text style={styles.rowTitle}>Aim for a file size</Text>
                    <Text style={styles.rowSub}>Best effort; the result may be larger if the target is impossible.</Text>
                  </View>
                  <Switch
                    value={targetEnabled}
                    onValueChange={setTargetEnabled}
                    trackColor={{ true: colors.brand }}
                  />
                </View>
                {targetEnabled ? (
                  <>
                    <View style={styles.chipRow}>
                      {targetPresets.map((preset) => (
                        <OptionChip
                          key={preset.label}
                          label={preset.label}
                          selected={targetBytes === preset.bytes}
                          onPress={() => {
                            setTargetBytes(preset.bytes);
                          }}
                        />
                      ))}
                    </View>
                    <NumberField
                      label="Custom target"
                      value={String(Math.max(1, Math.round(targetBytes / 1024)))}
                      onChangeText={updateTargetKb}
                      suffix="KB"
                    />
                    {format === 'png' ? (
                      <Text style={styles.warning}>PNG is lossless; target-size compression is disabled.</Text>
                    ) : null}
                  </>
                ) : null}
                <Text style={styles.label}>Quality</Text>
                <View style={styles.chipRow}>
                  {qualityOptions.map((value) => (
                    <OptionChip
                      key={value}
                      label={`${value}%`}
                      selected={quality === value}
                      onPress={() => setQuality(value)}
                    />
                  ))}
                </View>
              </SectionCard>
            ) : null}

            {mode === 'resize' ? (
              <SectionCard title="Dimensions" subtitle="Resize by pixels or percentage.">
                <View style={styles.segment}>
                  <View style={styles.segmentInner}>
                    {(['px', 'percent'] as const).map((value) => (
                      <Pressable
                        key={value}
                        onPress={() => setUnit(value)}
                        style={[styles.segmentItem, unit === value && styles.segmentItemActive]}>
                        <Text style={[styles.segmentText, unit === value && styles.segmentTextActive]}>
                          {value === 'px' ? 'Pixels' : 'Percent'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
                {unit === 'px' ? (
                  <View style={styles.fieldRow}>
                    <NumberField label="Width" value={String(width)} onChangeText={updateWidth} suffix="px" />
                    <NumberField label="Height" value={String(height)} onChangeText={updateHeight} suffix="px" />
                  </View>
                ) : (
                  <NumberField
                    label="Scale"
                    value={String(percent)}
                    onChangeText={(text) => setPercent(Number(text))}
                    suffix="%"
                  />
                )}
                <View style={styles.switchRow}>
                  <View style={styles.switchText}>
                    <Text style={styles.rowTitle}>Lock aspect ratio</Text>
                    <Text style={styles.rowSub}>Keep the original proportions when you edit one side.</Text>
                  </View>
                  <Switch
                    value={lockAspect}
                    onValueChange={setLockAspect}
                    trackColor={{ true: colors.brand }}
                  />
                </View>
                <Text style={styles.label}>Quick sizes</Text>
                <View style={styles.chipRow}>
                  {resizePresets.map((preset) => (
                    <OptionChip
                      key={preset.label}
                      label={preset.label}
                      onPress={() => {
                        if (preset.percent) {
                          setUnit('percent');
                          setPercent(preset.percent);
                        } else if (preset.width) {
                          setUnit('px');
                          const nextHeight = Math.round((preset.width * image.height) / image.width);
                          applyDimensions(preset.width, nextHeight);
                        }
                      }}
                    />
                  ))}
                </View>
                <Text style={styles.label}>Fit mode</Text>
                <View style={styles.chipRow}>
                  <OptionChip
                    label="Stretch"
                    selected={fitMode === 'stretch'}
                    onPress={() => setFitMode('stretch')}
                  />
                  <OptionChip
                    label="Center crop"
                    selected={fitMode === 'crop'}
                    onPress={() => setFitMode('crop')}
                  />
                  <OptionChip label="Fit" disabled onPress={() => undefined} />
                  <OptionChip label="Background" disabled onPress={() => undefined} />
                </View>
                <Text style={styles.help}>Fit/background modes require the native engine module.</Text>
              </SectionCard>
            ) : null}

            <SectionCard title="Output format" subtitle="JPEG and WebP support quality controls.">
              <View style={styles.chipRow}>
                {(['jpeg', 'png', 'webp'] as OutputFormat[]).map((value) => (
                  <OptionChip
                    key={value}
                    label={FORMAT_LABEL[value]}
                    selected={format === value}
                    onPress={() => setFormat(value)}
                  />
                ))}
                <OptionChip label="BMP (native)" disabled onPress={() => undefined} />
                <OptionChip label="TIFF (native)" disabled onPress={() => undefined} />
              </View>
              {format !== 'png' ? (
                <>
                  <Text style={styles.label}>Quality</Text>
                  <View style={styles.chipRow}>
                    {qualityOptions.map((value) => (
                      <OptionChip
                        key={value}
                        label={`${value}%`}
                        selected={quality === value}
                        onPress={() => setQuality(value)}
                      />
                    ))}
                  </View>
                </>
              ) : (
                <Text style={styles.help}>PNG is lossless and ignores the quality setting.</Text>
              )}
            </SectionCard>

            {result && !result.targetMet ? (
              <View style={styles.warningBox}>
                <Ionicons name="alert-circle-outline" size={18} color={colors.warning} />
                <Text style={styles.warningText}>
                  Target not met. The smallest result was {formatBytes(result.bytes)}. Try a smaller
                  dimension or a stronger compression target.
                </Text>
              </View>
            ) : null}

            <ActionButton
              label={result ? 'Process again' : `Preview ${titles[mode].toLowerCase()}`}
              onPress={runProcess}
              loading={processing}
            />

            {result ? (
              <SectionCard title="Result" subtitle={`${result.width} × ${result.height} · ${formatBytes(result.bytes)}`}>
                <View style={styles.resultActions}>
                  <ActionButton label="Save to Photos" onPress={onSaveToPhotos} />
                  <ActionButton label="Share" variant="secondary" onPress={onShare} />
                  <ActionButton label="Save as…" variant="ghost" onPress={onSaveAs} />
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    reset();
                    router.back();
                  }}
                  style={styles.startOver}>
                  <Text style={styles.startOverText}>Start over</Text>
                </Pressable>
              </SectionCard>
            ) : null}

            <View style={styles.note}>
              <Ionicons name="information-circle-outline" size={16} color={colors.muted} />
              <Text style={styles.noteText}>
                This Expo build processes JPEG, PNG, and WebP locally. Metadata is stripped. BMP/TIFF,
                DPI, and exact metadata retention are provided by the planned native Expo Module.
              </Text>
            </View>
          </>
        ) : (
          <SectionCard title="No photo selected" subtitle="Choose a photo to begin.">
            <ActionButton label="Choose photo" onPress={choosePhoto} />
          </SectionCard>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 60, gap: spacing.lg },
  changePhoto: { color: colors.resize, fontSize: 12, fontWeight: '800' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  metaItem: { flex: 1, gap: 2 },
  metaLabel: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  metaValue: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  label: { color: colors.muted, fontSize: 12, fontWeight: '600', marginTop: spacing.xs },
  help: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchText: { flex: 1, gap: 2 },
  rowTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  rowSub: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  warning: { color: colors.warning, fontSize: 11, lineHeight: 16 },
  fieldRow: { flexDirection: 'row', gap: spacing.md },
  segment: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: 3,
  },
  segmentInner: { flexDirection: 'row' },
  segmentItem: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentItemActive: { backgroundColor: colors.surface },
  segmentText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  segmentTextActive: { color: colors.ink, fontWeight: '800' },
  warningBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: '#FFF7EA',
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'flex-start',
  },
  warningText: { flex: 1, color: colors.inkSoft, fontSize: 11, lineHeight: 16 },
  resultActions: { gap: spacing.sm },
  startOver: { alignItems: 'center', paddingVertical: spacing.sm },
  startOverText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  note: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.xs, alignItems: 'flex-start' },
  noteText: { flex: 1, color: colors.muted, fontSize: 10, lineHeight: 15 },
});
