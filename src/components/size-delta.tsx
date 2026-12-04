import { StyleSheet, Text, View } from 'react-native';

import { formatBytes, percentSaved } from '@/types/image';
import { colors, radius, spacing } from '@/theme';

type Props = {
  inputBytes?: number | null;
  outputBytes?: number | null;
  inputLabel?: string;
  outputLabel?: string;
};

export function SizeDelta({ inputBytes, outputBytes, inputLabel, outputLabel }: Props) {
  const saved = percentSaved(inputBytes, outputBytes);
  return (
    <View style={styles.root}>
      <View style={styles.sizes}>
        <Text style={styles.before}>{inputLabel ?? formatBytes(inputBytes)}</Text>
        <Text style={styles.arrow}>→</Text>
        <Text style={styles.after}>{outputLabel ?? formatBytes(outputBytes)}</Text>
      </View>
      {saved != null ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>−{saved}%</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  sizes: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  before: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  arrow: { color: colors.muted, fontSize: 14 },
  after: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  badge: {
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  badgeText: { color: colors.brandDark, fontSize: 11, fontWeight: '800' },
});
