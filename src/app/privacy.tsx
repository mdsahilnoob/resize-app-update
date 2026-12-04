import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { colors, radius, spacing } from '@/theme';

export default function PrivacyScreen() {
  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <TopBar title="Privacy" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.title}>Local-first by design</Text>
          <Text style={styles.body}>
            Resize Lab processes selected images on your device. This build does not upload photos to
            a server and does not include the original app’s advertising, analytics, or account
            configuration.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>What is stored</Text>
          <Text style={styles.body}>
            Processed copies are saved in the app’s private document directory for the Recent list.
            Selected photos may be copied to the app cache while they are processed. You can clear the
            Recent list in Settings; clearing the list does not delete photos already saved to your
            gallery.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Permissions</Text>
          <Text style={styles.body}>
            The app asks for photo-library access only when you choose or save an image. It does not
            request camera, microphone, contacts, or location access. Android’s system photo picker and
            Storage Access Framework are used where available.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Third-party services</Text>
          <Text style={styles.body}>
            This build does not include AdMob, RevenueCat, or Play Billing credentials. A production
            release must add its own privacy policy, consent flow, Data Safety declaration, and
            server-verified purchase handling before enabling those services.
          </Text>
        </View>

        <Text style={styles.footer}>
          This privacy screen is a template for the port. Replace it with your own reviewed policy
          before publishing.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 48, gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.4 },
  heading: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  body: { color: colors.inkSoft, fontSize: 13, lineHeight: 20 },
  footer: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', paddingHorizontal: spacing.lg },
});
