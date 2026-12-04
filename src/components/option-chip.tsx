import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type Props = {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
  compact?: boolean;
};

export function OptionChip({ label, selected, disabled, onPress, compact }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected), disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        compact && styles.compact,
        selected && styles.selected,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <Text style={[styles.label, selected && styles.selectedLabel, disabled && styles.disabledLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { minHeight: 34, paddingHorizontal: spacing.md },
  selected: { backgroundColor: colors.brandSoft, borderColor: colors.brand },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.75 },
  label: { color: colors.inkSoft, fontSize: 13, fontWeight: '600' },
  selectedLabel: { color: colors.brandDark, fontWeight: '800' },
  disabledLabel: { color: colors.muted },
});
