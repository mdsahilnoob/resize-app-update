import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { Screen } from '@/components/screen';
import { colors, spacing } from '@/theme';

export default function NotFoundScreen() {
  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.root}>
        <Text style={styles.code}>404</Text>
        <Text style={styles.title}>This screen does not exist.</Text>
        <ActionButton label="Go to Home" onPress={() => router.replace('/(tabs)')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  code: { color: colors.brandDark, fontSize: 44, fontWeight: '900' },
  title: { color: colors.ink, fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
