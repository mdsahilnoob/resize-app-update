import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useIncomingShare } from 'expo-sharing';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ImagePanel } from '@/components/image-panel';
import { Screen } from '@/components/screen';
import { copyIncomingToCache, getImageSize } from '@/services/image-service';
import { useEditorStore } from '@/stores/editor-store';
import { useSettingsStore } from '@/stores/settings-store';
import { colors, radius, spacing } from '@/theme';
import { formatBytes, type EditorMode, type PickedImage } from '@/types/image';

const actions: { mode: EditorMode; title: string; subtitle: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
  { mode: 'compress', title: 'Compress', subtitle: 'Smaller file', icon: 'trending-down-outline', color: colors.compress },
  { mode: 'resize', title: 'Resize', subtitle: 'New size', icon: 'resize-outline', color: colors.resize },
  { mode: 'convert', title: 'Convert', subtitle: 'Other format', icon: 'swap-horizontal-outline', color: colors.convert },
];

export default function ShareScreen() {
  const { resolvedSharedPayloads, isResolving, error, clearSharedPayloads } = useIncomingShare();
  const [image, setImage] = useState<PickedImage | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const setEditorImage = useEditorStore((state) => state.setImage);
  const setMode = useEditorStore((state) => state.setMode);
  const setFormat = useEditorStore((state) => state.setFormat);
  const setQuality = useEditorStore((state) => state.setQuality);
  const defaultFormat = useSettingsStore((state) => state.defaultFormat);
  const defaultQuality = useSettingsStore((state) => state.defaultQuality);

  const firstPayload = resolvedSharedPayloads.find(
    (payload) => payload.contentType === 'image' && payload.contentUri,
  );
  const payloadUri = firstPayload?.contentUri ?? null;
  const payloadSize = firstPayload?.contentSize ?? undefined;
  const payloadName = firstPayload?.originalName ?? 'shared-image';
  const payloadMime = firstPayload?.contentMimeType ?? undefined;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!payloadUri) return;
      setLoadError(null);
      try {
        const localUri = await copyIncomingToCache(payloadUri);
        const size = await getImageSize(localUri);
        if (cancelled) return;
        setImage({
          uri: localUri,
          width: size.width,
          height: size.height,
          fileSize: payloadSize,
          fileName: payloadName,
          mimeType: payloadMime,
        });
      } catch (loadFailure) {
        if (!cancelled) {
          setLoadError(
            loadFailure instanceof Error
              ? loadFailure.message
              : 'Please try picking the image manually.',
          );
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [payloadUri, payloadSize, payloadName, payloadMime]);

  function choose(mode: EditorMode) {
    if (!image) return;
    setMode(mode);
    setEditorImage(image);
    setFormat(defaultFormat);
    setQuality(defaultQuality);
    clearSharedPayloads();
    router.replace({ pathname: '/editor', params: { mode } });
  }

  const payloadCount = resolvedSharedPayloads.filter(
    (payload) => payload.contentType === 'image' && payload.contentUri,
  ).length;

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="share-social-outline" size={22} color={colors.brandDark} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.title}>What should we do?</Text>
            <Text style={styles.subtitle}>
              {payloadCount > 1 ? `${payloadCount} images shared` : 'Image shared from another app'}
            </Text>
          </View>
        </View>

        {isResolving || (payloadUri && !image && !loadError) ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.brand} />
            <Text style={styles.loadingText}>Preparing your image…</Text>
          </View>
        ) : error || loadError ? (
          <EmptyState
            icon="alert-circle-outline"
            title="Could not read the share"
            message={loadError ?? error?.message ?? 'Please try picking the image manually.'}
          />
        ) : image ? (
          <>
            <ImagePanel uri={image.uri} width={image.width} height={image.height} />
            <View style={styles.meta}>
              <Text style={styles.metaText}>
                {image.fileName ?? 'Shared image'} · {image.width} × {image.height}
              </Text>
              {image.fileSize ? <Text style={styles.metaText}>{formatBytes(image.fileSize)}</Text> : null}
            </View>
            <View style={styles.actions}>
              {actions.map((action) => (
                <Pressable
                  key={action.mode}
                  accessibilityRole="button"
                  onPress={() => choose(action.mode)}
                  style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
                  <View style={[styles.actionIcon, { backgroundColor: action.color }]}>
                    <Ionicons name={action.icon} size={22} color={colors.white} />
                  </View>
                  <Text style={styles.actionTitle}>{action.title}</Text>
                  <Text style={styles.actionSubtitle}>{action.subtitle}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <EmptyState
            icon="images-outline"
            title="No shared image found"
            message="Open the Home tab and choose a photo, or share an image into Resize Lab from another app."
          />
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            clearSharedPayloads();
            router.replace('/(tabs)');
          }}
          style={styles.homeButton}>
          <Text style={styles.homeButtonText}>Go to Home</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 48, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.sm },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1, gap: 2 },
  title: { color: colors.ink, fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 12 },
  loading: { alignItems: 'center', gap: spacing.md, paddingVertical: 80 },
  loadingText: { color: colors.muted, fontSize: 12 },
  meta: { alignItems: 'center', gap: 2 },
  metaText: { color: colors.muted, fontSize: 11 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  pressed: { opacity: 0.82 },
  actionIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  actionTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  actionSubtitle: { color: colors.muted, fontSize: 10, textAlign: 'center' },
  homeButton: {
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  homeButtonText: { color: colors.resize, fontSize: 13, fontWeight: '800' },
});
