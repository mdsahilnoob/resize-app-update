import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';
import { deleteLocalFiles } from '@/services/image-service';
import { useEditorStore } from '@/stores/editor-store';
import { useSettingsStore } from '@/stores/settings-store';
import { colors, radius, spacing } from '@/theme';
import { formatBytes } from '@/types/image';

export default function RecentScreen() {
  const recent = useSettingsStore((state) => state.recent);
  const clearRecent = useSettingsStore((state) => state.clearRecent);
  const removeRecent = useSettingsStore((state) => state.removeRecent);
  const setImage = useEditorStore((state) => state.setImage);
  const setMode = useEditorStore((state) => state.setMode);

  function openItem(id: string) {
    const item = recent.find((entry) => entry.id === id);
    if (!item) return;
    setMode(item.mode);
    setImage({
      uri: item.uri,
      width: item.width,
      height: item.height,
      fileSize: item.bytes,
      fileName: item.uri.split('/').pop() ?? 'image',
    });
    router.push({ pathname: '/editor', params: { mode: item.mode } });
  }

  function confirmClear() {
    Alert.alert('Clear recent items?', 'This only removes the history list and app-owned copies. Saved photos stay in your gallery.', [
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

  function removeItem(id: string) {
    const item = recent.find((entry) => entry.id === id);
    removeRecent(id);
    if (item) deleteLocalFiles([item.uri]).catch(() => undefined);
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Recent</Text>
            <Text style={styles.subtitle}>{recent.length} processed photo{recent.length === 1 ? '' : 's'}</Text>
          </View>
          {recent.length > 0 ? (
            <Pressable onPress={confirmClear} accessibilityRole="button" style={styles.clearButton}>
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          ) : null}
        </View>

        {recent.length === 0 ? (
          <EmptyState
            icon="time-outline"
            title="Nothing here yet"
            message="Processed photos are added to this list. Start with Compress, Resize, or Convert on the Home tab."
          />
        ) : (
          <View style={styles.list}>
            {recent.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => openItem(item.id)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <View style={styles.thumb}>
                  <Ionicons name="image" size={24} color={colors.brandDark} />
                </View>
                <View style={styles.meta}>
                  <Text style={styles.rowTitle}>
                    {item.mode === 'compress' ? 'Compressed' : item.mode === 'resize' ? 'Resized' : 'Converted'} photo
                  </Text>
                  <Text style={styles.rowSub}>
                    {item.width} × {item.height} · {formatBytes(item.bytes)} · {item.format.toUpperCase()}
                  </Text>
                  <Text style={styles.rowDate}>{new Date(item.createdAt).toLocaleString()}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove from recent"
                  onPress={(event) => {
                    event.stopPropagation();
                    removeItem(item.id);
                  }}
                  hitSlop={10}
                  style={styles.remove}>
                  <Ionicons name="close" size={16} color={colors.muted} />
                </Pressable>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 120, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 2 },
  clearButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  clearText: { color: colors.danger, fontSize: 12, fontWeight: '800' },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  pressed: { opacity: 0.82 },
  thumb: {
    width: 58,
    height: 58,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: { flex: 1, gap: 2 },
  rowTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  rowSub: { color: colors.muted, fontSize: 11 },
  rowDate: { color: colors.muted, fontSize: 10 },
  remove: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
