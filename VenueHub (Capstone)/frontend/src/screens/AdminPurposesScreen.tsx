/**
 * AdminPurposesScreen.tsx: the booking purposes: what a booking can be for, each with its own longest booking.
 *
 * Layer:   screen
 * Uses:    hooks/useAdminPurposes, components (PurposeRow, EmptyState, RowSkeleton, Button, BackButton, ScreenFrame),
 *          expo-router
 * Used by: app/(app)/admin/purposes.tsx, the route "/admin/purposes"; opened from the Facilities tab
 * Why:     a wedding in the hall may take 8 hours while a class takes 2, so the allowed length depends on the purpose.
 *          A purpose can only shorten what a facility allows; the facility's own limit is always the ceiling. Purposes
 *          are switched off, never deleted, so bookings already made keep their label.
 */
import { useRouter } from "expo-router";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { PurposeRow } from "@/components/admin/PurposeRow";
import { BackButton } from "@/components/common/BackButton";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { useAdminPurposes } from "@/hooks/useAdminPurposes";
import { colors, space, type } from "@/theme";

export function AdminPurposesScreen() {
  const router = useRouter();
  const list = useAdminPurposes();

  function renderEmpty() {
    if (list.loading) return <RowSkeleton />;
    if (list.error) return <EmptyState illustration="offline" title="We could not load the purposes" message={list.error} actionLabel="Try again" onAction={list.reload} />;
    return <EmptyState illustration="admin-tags" title="No purposes yet" message="Add what a booking can be for, such as a class or a wedding." />;
  }

  return (
    <ScreenFrame edges={["top", "bottom"]}>
      <FlatList
        data={list.loading ? [] : list.purposes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <BackButton onPress={() => router.back()} />
            <Text style={styles.title}>Booking purposes</Text>
            <Text style={styles.subtitle}>Each purpose has its own longest booking. A facility's own limit is never exceeded.</Text>
            <Button label="Add a purpose" onPress={() => router.push({ pathname: "/admin/purpose/[id]", params: { id: "new" } })} />
          </View>
        }
        ListEmptyComponent={renderEmpty()}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} colors={[colors.primary]} tintColor={colors.primary} />}
        renderItem={({ item }) => <PurposeRow purpose={item} onPress={() => router.push({ pathname: "/admin/purpose/[id]", params: { id: String(item.id) } })} />}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6] },
  header: { gap: space[3], marginBottom: space[3] },
  title: { ...type.display, color: colors.text },
  subtitle: { ...type.body, color: colors.textMuted },
  gap: { height: space[3] },
});
