/**
 * AdminReservationsScreen.tsx: the administrator's Reservations tab: everyone's bookings (layout only).
 *
 * Layer:   screen
 * Uses:    hooks (useAdminReservations, useAdminCancel), components (AdminReservationCard,
 *          ChoiceChips, EmptyState, RowSkeleton, StatusBanner, ScreenFrame), react-native's Alert
 * Used by: app/(app)/(tabs)/reservations.tsx, the route "/reservations"
 * Why:     an administrator needs to see who has booked what, filter it, and cancel a booking when something goes
 *          wrong. Cancelling is destructive, so it asks first and names the member, who is notified. If more than 50
 *          bookings exist, the screen says how many are shown, rather than pretending the list is complete.
 */
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { AdminReservationCard } from "@/components/admin/AdminReservationCard";
import { ChoiceChips } from "@/components/common/ChoiceChips";
import { EmptyState } from "@/components/common/EmptyState";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { StatusBanner } from "@/components/common/StatusBanner";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { useAdminReservations } from "@/hooks/useAdminReservations";
import { useAdminCancel } from "@/hooks/useAdminCancel";
import { Reservation } from "@/models/booking";
import { StatusFilter } from "@/models/admin";
import { colors, space, type } from "@/theme";
import { formatDateTime } from "@/utils/time";

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "CANCELLED", label: "Cancelled" },
];

export function AdminReservationsScreen() {
  const list = useAdminReservations();
  const cancelling = useAdminCancel(list.refresh);
  const now = Date.now();

  function confirmCancel(reservation: Reservation) {
    const who = reservation.memberName ?? "the member";
    Alert.alert("Cancel this booking?", `${who}, ${reservation.facilityName}, ${formatDateTime(reservation.startAt)}. ${who} will be notified.`, [
      { text: "Keep booking", style: "cancel" },
      { text: "Cancel booking", style: "destructive", onPress: () => void cancelling.cancel(reservation.id) },
    ]);
  }

  function renderEmpty() {
    if (list.loading) return <RowSkeleton />;
    if (list.error) return <EmptyState illustration="offline" title="We could not load the bookings" message={list.error} actionLabel="Try again" onAction={list.reload} />;
    return <EmptyState illustration="admin-desk" title="No bookings here" message={list.filter === "ALL" ? "Bookings made by members will show up here." : "No bookings match this filter."} />;
  }

  return (
    <ScreenFrame>
      <FlatList
        data={list.loading ? [] : list.items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Reservations</Text>
            <ChoiceChips options={FILTERS} selected={list.filter} onSelect={list.setFilter} />
            {cancelling.error ? <StatusBanner tone="danger" message={cancelling.error} actionLabel="Dismiss" onAction={cancelling.clearError} /> : null}
          </View>
        }
        ListFooterComponent={list.totalItems > list.items.length ? <Text style={styles.note}>Showing the latest {list.items.length} of {list.totalItems} bookings.</Text> : undefined}
        ListEmptyComponent={renderEmpty()}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} colors={[colors.primary]} tintColor={colors.primary} />}
        renderItem={({ item }) => <AdminReservationCard reservation={item} nowMs={now} busy={cancelling.busyId === item.id} onCancel={() => confirmCancel(item)} />}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6] },
  header: { gap: space[3], marginBottom: space[3] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  note: { ...type.bodySmall, color: colors.textMuted, textAlign: "center", marginTop: space[4] },
  gap: { height: space[3] },
});
