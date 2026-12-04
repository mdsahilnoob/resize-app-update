import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { OptionChip } from '@/components/option-chip';
import { Screen } from '@/components/screen';
import { SectionCard } from '@/components/section-card';
import { deleteLocalFiles } from '@/services/image-service';
import { useSettingsStore } from '@/stores/settings-store';
import type { OutputFormat } from '@/types/image';
import { colors, radius, spacing } from '@/theme';

const formats: { label: string; value: OutputFormat }[] = [
  { label: 'JPEG', value: 'jpeg' },
  { label: 'PNG', value: 'png' },
  { label: 'WebP', value: 'webp' },
];

const qualities = [60, 75, 80, 85, 95];

export default function SettingsScreen() {
  const defaultFormat = useSettingsStore((state) => state.defaultFormat);
  const defaultQuality = useSettingsStore((state) => state.defaultQuality);
  const isPro = useSettingsStore((state) => state.isPro);
  const onboardingComplete = useSettingsStore((state) => state.onboardingComplete);
  const recent = useSettingsStore((state) => state.recent);
  const setDefaultFormat = useSettingsStore((state) => state.setDefaultFormat);
  const setDefaultQuality = useSettingsStore((state) => state.setDefaultQuality);
  const setOnboardingComplete = useSettingsStore((state) => state.setOnboardingComplete);
  const setPro = useSettingsStore((state) => state.setPro);
  const clearRecent = useSettingsStore((state) => state.clearRecent);

  function confirmClear() {
    Alert.alert('Clear recent items?', 'The history list and app-owned copies will be removed. Saved photos remain in your gallery.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          const uris = recent.map((item) => item.uri);
          clearRecent();
          deleteLocalFiles(uris).catch(() => undefined);
        },
      },
    ]);
  }

  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>Defaults and privacy controls</Text>
        </View>

        <SectionCard title="Default output" subtitle="Used when you open a new editor.">
          <View style={styles.chipRow}>
            {formats.map((format) => (
              <OptionChip
                key={format.value}
                label={format.label}
                selected={defaultFormat === format.value}
                onPress={() => setDefaultFormat(format.value)}
              />
            ))}
          </View>
          <View style={styles.qualityHeader}>
            <Text style={styles.label}>Quality</Text>
            <Text style={styles.value}>{defaultQuality}%</Text>
          </View>
          <View style={styles.chipRow}>
            {qualities.map((quality) => (
              <OptionChip
                key={quality}
                label={`${quality}%`}
                selected={defaultQuality === quality}
                onPress={() => setDefaultQuality(quality)}
              />
            ))}
          </View>
          <Text style={styles.help}>
            PNG is lossless; quality applies to JPEG and WebP. Target-file-size compression is available
            in the editor.
          </Text>
        </SectionCard>

        <SectionCard title="Pro" subtitle="Monetization and entitlement integration">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/pro')}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <View style={styles.rowIcon}>
              <Ionicons name="sparkles-outline" size={18} color={colors.brandDark} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{isPro ? 'Pro is active' : 'Resize Lab Pro'}</Text>
              <Text style={styles.rowSub}>
                {isPro ? 'Unlimited batch runs in this build.' : 'Unlimited batch, future native formats, no ads.'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
          {__DEV__ ? (
            <View style={styles.switchRow}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Developer: simulate Pro</Text>
                <Text style={styles.rowSub}>For local testing only; production uses billing.</Text>
              </View>
              <Switch value={isPro} onValueChange={setPro} trackColor={{ true: colors.brand }} />
            </View>
          ) : null}
        </SectionCard>

        <SectionCard title="Native engine" subtitle="Feature parity path">
          <View style={styles.infoRow}>
            <Ionicons name="construct-outline" size={18} color={colors.warning} />
            <Text style={styles.infoText}>
              This Expo build uses the JS image pipeline for JPEG, PNG, and WebP. BMP, TIFF, DPI,
              metadata retention, and exact target-size parity require the native Kotlin Expo Module.
            </Text>
          </View>
        </SectionCard>

        <SectionCard title="Data">
          <Pressable
            accessibilityRole="button"
            onPress={confirmClear}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <View style={[styles.rowIcon, { backgroundColor: '#FDECEA' }]}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Clear recent items</Text>
              <Text style={styles.rowSub}>Does not delete photos already saved to your gallery.</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/onboarding')}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <View style={styles.rowIcon}>
              <Ionicons name="leaf-outline" size={18} color={colors.brandDark} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Replay onboarding</Text>
              <Text style={styles.rowSub}>
                {onboardingComplete ? 'The tour has been completed.' : 'The tour has not been completed yet.'}
              </Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setOnboardingComplete(false);
              router.push('/onboarding');
            }}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <View style={styles.rowIcon}>
              <Ionicons name="refresh-outline" size={18} color={colors.brandDark} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Reset tour state</Text>
              <Text style={styles.rowSub}>Show the intro again on the next visit.</Text>
            </View>
          </Pressable>
        </SectionCard>

        <SectionCard title="About">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/privacy')}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <View style={styles.rowIcon}>
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.brandDark} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Privacy</Text>
              <Text style={styles.rowSub}>How images and local data are handled.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
          <View style={styles.aboutRow}>
            <Text style={styles.label}>Version</Text>
            <Text style={styles.value}>{version}</Text>
          </View>
          <Text style={styles.help}>
            Resize Lab is an Expo + React Native port. Original branding, artwork, keys, and secrets
            are not included. Replace the placeholder bundle identifiers and monetization config
            before release.
          </Text>
        </SectionCard>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 120, gap: spacing.lg },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  qualityHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  value: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  help: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.75 },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  rowSub: { color: colors.muted, fontSize: 11, lineHeight: 15 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: '#FFF7EA',
    borderRadius: radius.md,
    padding: spacing.md,
  },
  infoText: { flex: 1, color: colors.inkSoft, fontSize: 11, lineHeight: 16 },
  aboutRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
