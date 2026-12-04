import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { Screen } from '@/components/screen';
import { SectionCard } from '@/components/section-card';
import { TopBar } from '@/components/top-bar';
import { useSettingsStore } from '@/stores/settings-store';
import { colors, radius, spacing } from '@/theme';

const benefits = [
  { icon: 'layers-outline', title: 'Unlimited batch runs', body: 'Remove the 3-runs-per-day free limit.' },
  { icon: 'sparkles-outline', title: 'Future native formats', body: 'BMP, TIFF, DPI, and metadata retention through the native Expo Module.' },
  { icon: 'ban-outline', title: 'No ads', body: 'The production integration uses AdMob/UMP; this build ships without ad units.' },
  { icon: 'shield-checkmark-outline', title: 'Keep camera details', body: 'Optional metadata retention once the native engine lands.' },
];

export default function ProScreen() {
  const isPro = useSettingsStore((state) => state.isPro);
  const setPro = useSettingsStore((state) => state.setPro);

  function showSetup() {
    Alert.alert(
      'Billing not configured',
      'This port does not include the original app’s keys or secrets. Add your RevenueCat/Play Billing configuration and product IDs before enabling purchases.',
    );
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <TopBar title="Resize Lab Pro" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="sparkles" size={28} color={colors.brandDark} />
          </View>
          <Text style={styles.title}>{isPro ? 'Pro is active' : 'Do more with Resize Lab'}</Text>
          <Text style={styles.subtitle}>
            {isPro
              ? 'This build has Pro enabled locally for testing.'
              : 'A production build connects this screen to Google Play Billing and a verified entitlement.'}
          </Text>
        </View>

        <SectionCard title="Pro benefits">
          {benefits.map((benefit) => (
            <View key={benefit.title} style={styles.benefit}>
              <View style={styles.benefitIcon}>
                <Ionicons name={benefit.icon as keyof typeof Ionicons.glyphMap} size={18} color={colors.brandDark} />
              </View>
              <View style={styles.benefitText}>
                <Text style={styles.benefitTitle}>{benefit.title}</Text>
                <Text style={styles.benefitBody}>{benefit.body}</Text>
              </View>
            </View>
          ))}
        </SectionCard>

        <SectionCard title="Purchase" subtitle="Requires your own Play Console and billing configuration.">
          <ActionButton label="Purchase Pro (setup required)" onPress={showSetup} />
          <ActionButton label="Restore purchases (setup required)" variant="secondary" onPress={showSetup} />
          <Text style={styles.help}>
            The original app’s AdMob IDs, product IDs, and signing material were not copied. Configure
            RevenueCat or Play Billing in your own project before release.
          </Text>
        </SectionCard>

        {__DEV__ ? (
          <SectionCard title="Developer" subtitle="Local testing only.">
            <View style={styles.switchRow}>
              <View style={styles.benefitText}>
                <Text style={styles.benefitTitle}>Simulate Pro entitlement</Text>
                <Text style={styles.benefitBody}>Used by the batch limit and Pro screen in this build.</Text>
              </View>
              <Switch value={isPro} onValueChange={setPro} trackColor={{ true: colors.brand }} />
            </View>
          </SectionCard>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 48, gap: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.ink, fontSize: 26, fontWeight: '900', textAlign: 'center', letterSpacing: -0.6 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  benefit: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  benefitIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: { flex: 1, gap: 2 },
  benefitTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  benefitBody: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  help: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
