import { MD3LightTheme, type MD3Theme } from 'react-native-paper';

import { colors } from './tokens';

export const paperTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.brand,
    onPrimary: colors.white,
    primaryContainer: colors.brandSoft,
    onPrimaryContainer: colors.brandDark,
    secondary: colors.resize,
    secondaryContainer: '#E6EDFF',
    onSecondaryContainer: colors.resize,
    tertiary: colors.convert,
    background: colors.background,
    surface: colors.surface,
    surfaceVariant: colors.surfaceMuted,
    outline: colors.border,
    error: colors.danger,
  },
};

export * from './tokens';
