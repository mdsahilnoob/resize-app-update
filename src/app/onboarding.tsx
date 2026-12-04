import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { useSettingsStore } from '@/stores/settings-store';
import { colors, radius, spacing } from '@/theme';

const steps: {
  title: string;
  body: string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: [string, string];
}[] = [
  {
    title: 'Compress without the guesswork',
    body: 'Pick a preset or set a target file size. Resize Lab adjusts quality and dimensions to get close, entirely on your device.',
    icon: 'trending-down-outline',
    colors: ['#0DB56E', '#067A4A'],
  },
  {
    title: 'Resize to exact dimensions',
    body: 'Use pixels or percentages, lock the aspect ratio, and preview the result before saving to your gallery or sharing it.',
    icon: 'resize-outline',
    colors: ['#2F6FED', '#1B4DB8'],
  },
  {
    title: 'Convert and keep control',
    body: 'Move between JPEG, PNG, and WebP. Originals are never uploaded, and metadata is stripped in this build.',
    icon: 'swap-horizontal-outline',
    colors: ['#7A4DFF', '#4F2CB8'],
  },
];

export default function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const setOnboardingComplete = useSettingsStore((state) => state.setOnboardingComplete);
  const step = steps[index];

  function finish() {
    setOnboardingComplete(true);
    router.replace('/(tabs)');
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.top}>
        <Text style={styles.brand}>RESIZE LAB</Text>
        <Pressable accessibilityRole="button" onPress={finish} hitSlop={10}>
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.body}>
        <LinearGradient colors={step.colors} style={styles.art}>
          <View style={styles.artRing}>
            <Ionicons name={step.icon} size={64} color={colors.white} />
          </View>
          <View style={styles.artChip}>
            <Ionicons name="shield-checkmark" size={14} color={colors.white} />
            <Text style={styles.artChipText}>On-device</Text>
          </View>
        </LinearGradient>

        <View style={styles.text}>
          <Text style={styles.title}>{step.title}</Text>
          <Text style={styles.description}>{step.body}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {steps.map((entry, dotIndex) => (
            <View
              key={entry.title}
              style={[styles.dot, dotIndex === index && styles.dotActive]}
            />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (index === steps.length - 1) {
              finish();
            } else {
              setIndex(index + 1);
            }
          }}
          style={({ pressed }) => [styles.next, pressed && styles.pressed]}>
          <Text style={styles.nextText}>{index === steps.length - 1 ? 'Get started' : 'Next'}</Text>
          <Ionicons name="arrow-forward" size={18} color={colors.white} />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  brand: { color: colors.brandDark, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  skip: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  body: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.xl, gap: spacing.xl },
  art: {
    flex: 1,
    maxHeight: 360,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  artRing: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  artChip: {
    position: 'absolute',
    bottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(11,31,22,0.24)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  artChipText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  text: { gap: spacing.sm },
  title: { color: colors.ink, fontSize: 28, fontWeight: '900', letterSpacing: -0.7, lineHeight: 34 },
  description: { color: colors.inkSoft, fontSize: 14, lineHeight: 21 },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 24, backgroundColor: colors.brand },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    minHeight: 54,
  },
  pressed: { opacity: 0.86 },
  nextText: { color: colors.white, fontSize: 15, fontWeight: '800' },
});
