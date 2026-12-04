import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/theme';

type Props = PropsWithChildren<{
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}>;

export function Screen({ children, edges = ['top', 'left', 'right'] }: Props) {
  return (
    <View style={styles.root}>
      <SafeAreaView edges={edges} style={styles.safe}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
});
