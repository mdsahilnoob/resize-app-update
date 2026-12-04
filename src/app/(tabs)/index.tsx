import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ToolCard } from '@/components/tool-card';
import { useEditorStore } from '@/stores/editor-store';
import { useSettingsStore } from '@/stores/settings-store';
import type { EditorMode } from '@/types/image';
import { formatBytes } from '@/types/image';
import { colors, radius, spacing, typography } from '@/theme';
import { pickImages } from '@/services/image-service';

function ago(timestamp: number): string {
  const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function HomeScreen() {
  const recent = useSettingsStore((state) => state.recent);
  const onboardingComplete = useSettingsStore((state) => state.onboardingComplete);
  const setImage = useEditorStore((state) => state.setImage);
  const setMode = useEditorStore((state) => state.setMode);
  const setFormat = useEditorStore((state) => state.setFormat);
  const setQuality = useEditorStore((state) => state.setQuality);
  const defaultFormat = useSettingsStore((state) => state.defaultFormat);
  const defaultQuality = useSettingsStore((state) => state.defaultQuality);

  async function openTool(mode: EditorMode) {
    Haptics.selectionAsync().catch(() => undefined);
    try {
      const images = await pickImages(false);
      if (!images.length) return;
      setMode(mode);
      setImage(images[0]);
      setFormat(defaultFormat);
      setQuality(defaultQuality);
      router.push({ pathname: '/editor', params: { mode } });
    } catch (error) {
      Alert.alert('Could not open image', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  function openRecent(id: string) {
    const item = recent.find((entry) => entry.id === id);
    if (!item) return;
    setMode(item.mode);
    setImage({
      uri: item.uri,
      width: item.width,
      height: item.height,
      fileSize: item.bytes,
      fileName: item.uri.split('/').pop() ?? 'image',
    });
    setFormat(item.format);
    router.push({ pathname: '/editor', params: { mode: item.mode } });
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic">
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>PRIVATE · OFFLINE</Text>
            <Text style={styles.title}>Resize Lab</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open Pro"
              onPress={() => router.push('/pro')}
              style={({ pressed }) => [styles.proPill, pressed && styles.pressed]}>
              <Ionicons name="sparkles" size={14} color={colors.brandDark} />
              <Text style={styles.proText}>PRO</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              onPress={() => router.navigate('/(tabs)/settings')}
              style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}>
              <Ionicons name="settings-outline" size={20} color={colors.ink} />
            </Pressable>
          </View>
        </View>

        <LinearGradient
          colors={['#0DB56E', '#067A4A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="image-outline" size={26} color={colors.white} />
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>Smaller files. Exact sizes.</Text>
            <Text style={styles.heroBody}>
              Resize, compress, and convert photos entirely on your device. Nothing is uploaded.
            </Text>
          </View>
        </LinearGradient>

        {!onboardingComplete ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/onboarding')}
            style={({ pressed }) => [styles.tipCard, pressed && styles.pressed]}>
            <View style={styles.tipIcon}>
              <Ionicons name="leaf-outline" size={18} color={colors.brandDark} />
            </View>
            <View style={styles.tipText}>
              <Text style={styles.tipTitle}>New here? Take the 30-second tour</Text>
              <Text style={styles.tipBody}>Learn the three main tools and how to save results.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ) : null}

        <Text style={styles.sectionTitle}>Pick a tool</Text>
        <View style={styles.grid}>
          <ToolCard
            title="Compress"
            subtitle="Shrink file size"
            icon="trending-down-outline"
            color={colors.compress}
            onPress={() => openTool('compress')}
          />
          <ToolCard
            title="Resize"
            subtitle="Change dimensions"
            icon="resize-outline"
            color={colors.resize}
            onPress={() => openTool('resize')}
          />
          <ToolCard
            title="Convert"
            subtitle="Change format"
            icon="swap-horizontal-outline"
            color={colors.convert}
            onPress={() => openTool('convert')}
          />
          <ToolCard
            title="Batch"
            subtitle="Many photos at once"
            icon="layers-outline"
            color={colors.batch}
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              router.push('/batch');
            }}
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent</Text>
          {recent.length > 0 ? (
            <Pressable onPress={() => router.navigate('/(tabs)/recent')} accessibilityRole="button">
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          ) : null}
        </View>

        {recent.length === 0 ? (
          <View style={styles.recentEmpty}>
            <View style={styles.recentEmptyIcon}>
              <Ionicons name="time-outline" size={20} color={colors.brandDark} />
            </View>
            <View style={styles.recentEmptyText}>
              <Text style={styles.recentEmptyTitle}>Your processed photos will appear here</Text>
              <Text style={styles.recentEmptyBody}>
                Pick a tool above, or share a photo into the app from another app.
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.recentList}>
            {recent.slice(0, 3).map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Open ${item.mode} result`}
                onPress={() => openRecent(item.id)}
                style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}>
                <View style={styles.thumbWrap}>
                  <Ionicons name="image" size={22} color={colors.brandDark} />
                </View>
                <View style={styles.recentMeta}>
                  <Text style={styles.recentTitle} numberOfLines={1}>
                    {item.mode === 'compress' ? 'Compressed' : item.mode === 'resize' ? 'Resized' : 'Converted'}{' '}
                    photo
                  </Text>
                  <Text style={styles.recentSub}>
                    {item.width} × {item.height} · {formatBytes(item.bytes)} · {ago(item.createdAt)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.shareTip}>
          <View style={styles.shareTipIcon}>
            <Ionicons name="share-social-outline" size={18} color={colors.resize} />
          </View>
          <View style={styles.shareTipText}>
            <Text style={styles.shareTipTitle}>Share a photo into Resize Lab</Text>
            <Text style={styles.shareTipBody}>
              Use any app’s share sheet, choose Resize Lab, then pick Compress, Resize, or Convert.
            </Text>
          </View>
        </View>

        <Text style={styles.footnote}>
          Resize Lab processes images locally. This build uses the Expo image pipeline; the native
          engine extension adds BMP/TIFF, DPI, and metadata controls.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 120, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerText: { gap: 2 },
  eyebrow: { color: colors.brandDark, fontSize: 10, fontWeight: '800', letterSpacing: 1.3 },
  title: { color: colors.ink, fontSize: typography.title, fontWeight: '900', letterSpacing: -0.8 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  proPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  proText: { color: colors.brandDark, fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  roundButton: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.8 },
  hero: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'flex-start',
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: { flex: 1, gap: 5 },
  heroTitle: { color: colors.white, fontSize: 22, fontWeight: '900', letterSpacing: -0.4 },
  heroBody: { color: 'rgba(255,255,255,0.86)', fontSize: 13, lineHeight: 19 },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  tipIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipText: { flex: 1, gap: 2 },
  tipTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  tipBody: { color: colors.muted, fontSize: 11, lineHeight: 15 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '900', letterSpacing: -0.2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seeAll: { color: colors.resize, fontSize: 12, fontWeight: '800' },
  recentEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  recentEmptyIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentEmptyText: { flex: 1, gap: 2 },
  recentEmptyTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  recentEmptyBody: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  recentList: { gap: spacing.sm },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  thumbWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentMeta: { flex: 1, gap: 2 },
  recentTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  recentSub: { color: colors.muted, fontSize: 11 },
  shareTip: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: '#EEF3FF',
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  shareTipIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareTipText: { flex: 1, gap: 3 },
  shareTipTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  shareTipBody: { color: colors.inkSoft, fontSize: 11, lineHeight: 16 },
  footnote: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center' },
});
