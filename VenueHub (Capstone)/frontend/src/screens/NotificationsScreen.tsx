/**
 * NotificationsScreen.tsx: the list of notices (booking confirmed, cancelled, payment...).
 *
 * Layer:   screen
 * Uses:    hooks/useNotifications, components (BackButton, EmptyState, RowSkeleton, StatusBanner, ScreenFrame), utils/time
 * Used by: app/(app)/notifications.tsx
 * Why:     push messages disappear from the phone's shade; this keeps them. Unread ones have a teal bar and bold title;
 *          tapping one marks it read. Pull down to refresh.
 */
import { useRouter } from "expo-router";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { BackButton } from "@/components/common/BackButton";
import { EmptyState } from "@/components/common/EmptyState";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { StatusBanner } from "@/components/common/StatusBanner";
import { useNotifications } from "@/hooks/useNotifications";
import { colors, radius, space, type } from "@/theme";
import { formatDateTime } from "@/utils/time";

export function NotificationsScreen() {
  const router = useRouter();
  const { items, loading, refreshing, error, reload, refresh, open } = useNotifications();

  function renderEmpty() {
    if (loading) return <RowSkeleton />;
    if (error) return <StatusBanner tone="danger" message={error} actionLabel="Try again" onAction={reload} />;
    return <EmptyState illustration="notifications" title="Nothing new" message="Booking and payment notices will show up here." />;
  }

  return (
    <ScreenFrame edges={["top", "bottom"]}>
      <FlatList
        data={items}
        keyExtractor={(n) => String(n.id)}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <BackButton onPress={() => router.back()} />
            <Text style={styles.title}>Notifications</Text>
          </View>
        }
        ListEmptyComponent={renderEmpty()}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} tintColor={colors.primary} />}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" onPress={() => open(item.id)} style={[styles.card, !item.read && styles.unread]}>
            <Text style={[styles.cardTitle, !item.read && styles.bold]}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
            <Text style={styles.when}>{formatDateTime(item.createdAt)}</Text>
          </Pressable>
        )}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6] },
  header: { gap: space[2], marginBottom: space[4] },
  title: { ...type.display, color: colors.text },
  gap: { height: space[3] },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space[4], gap: space[1] },
  unread: { borderLeftWidth: 4, borderLeftColor: colors.highlight },
  cardTitle: { ...type.subtitle, color: colors.text },
  bold: { ...type.heading },
  body: { ...type.body, color: colors.text },
  when: { ...type.caption, color: colors.textMuted },
});
