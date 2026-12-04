import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type Props = {
  uri?: string | null;
  width?: number;
  height?: number;
  onPress?: () => void;
  label?: string;
};

export function ImagePanel({ uri, width, height, onPress, label = 'Choose photo' }: Props) {
  const content = uri ? (
    <Image source={{ uri }} style={styles.image} contentFit="contain" transition={150} />
  ) : (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name="image-outline" size={30} color={colors.brandDark} />
      </View>
      <Text style={styles.emptyTitle}>{label}</Text>
      <Text style={styles.emptyText}>Pick an image to get started</Text>
    </View>
  );

  return (
    <View style={styles.frame}>
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
          {content}
        </Pressable>
      ) : (
        content
      )}
      {uri && width && height ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {width} × {height}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  image: { width: '100%', height: 300, backgroundColor: colors.surfaceMuted },
  empty: { minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  emptyText: { color: colors.muted, fontSize: 12 },
  badge: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    backgroundColor: 'rgba(11,31,22,0.72)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: '700' },
});
