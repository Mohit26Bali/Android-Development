/**
 * MyBookingsScreen.tsx: the My bookings tab: upcoming bookings first, then earlier ones (layout only).
 *
 * Layer:   screen
 * Uses:    hooks (useMyReservations, useCancelReservation, useBookingUsage, usePayment), components (ReservationCard, UsageCard, EmptyState, RowSkeleton,
 *          StatusBanner, ScreenFrame), expo-router (to the Facilities tab), react-native's Alert
 * Used by: app/(app)/(tabs)/bookings.tsx, the route "/bookings"
 * Why:     a confirmed booking is one tappable card that opens the Change booking screen, where it is changed, moved or
 *          cancelled; an unpaid one has Pay and a quiet "Give up" link. Giving up is destructive, so it asks first with the
 *          destructive choice in red, as the design system says. If the server refuses or the booking is already gone, the
 *          reason is shown and the list reloads to match the server. With no bookings at all the
 *          screen shows its empty state with one action: find a facility.
 */
import { useRouter } from "expo-router";
import { Alert, RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";

import { ReservationCard } from "@/components/booking/ReservationCard";
import { UsageCard } from "@/components/booking/UsageCard";
import { CelebrationModal } from "@/components/booking/CelebrationModal";
import { EmptyState } from "@/components/common/EmptyState";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { StatusBanner } from "@/components/common/StatusBanner";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { useBookingUsage } from "@/hooks/useBookingUsage";
import { useCancelReservation } from "@/hooks/useCancelReservation";
import { usePayment } from "@/hooks/usePayment";
import { useMyReservations } from "@/hooks/useMyReservations";
import { Reservation } from "@/models/booking";
import { colors, space, type } from "@/theme";
import { formatDateTime } from "@/utils/time";

export function MyBookingsScreen() {
  const router = useRouter();
  const bookings = useMyReservations();
  const usage = useBookingUsage();
  // Cancelling frees allowance, so the allowance card reloads together with the list.
  const cancelling = useCancelReservation(() => {
    void bookings.refresh();
    void usage.refresh();
  });
  const now = Date.now(); // each unpaid card ticks its own countdown (PayCountdown), so the list does not redraw every second
  const payment = usePayment(() => {
    void bookings.refresh();
    void usage.refresh();
  });

  // Giving up an unpaid booking is destructive: ask first. (Cancelling a confirmed one happens on its own screen.)
  function confirmGiveUp(reservation: Reservation) {
    Alert.alert("Give up this booking?", `${reservation.facilityName}, ${formatDateTime(reservation.startAt)}. The slot is released. Nothing was charged.`, [
      { text: "Keep booking", style: "cancel" },
      { text: "Give up", style: "destructive", onPress: () => void cancelling.cancel(reservation.id) },
    ]);
  }

  const sections = [
    { title: "Upcoming", data: bookings.upcoming },
    { title: "Earlier", data: bookings.earlier },
  ].filter((section) => section.data.length > 0);

  function renderEmpty() {
    if (bookings.loading) return <RowSkeleton />;
    if (bookings.error) return <EmptyState illustration="offline" title="We could not load your bookings" message={bookings.error} actionLabel="Try again" onAction={bookings.reload} />;
    return <EmptyState illustration="upcoming" title="No bookings yet" message="When you book a slot, it will show up here." actionLabel="Find a facility" onAction={() => router.navigate("/")} />;
  }

  return (
    <ScreenFrame>
      <CelebrationModal
        visible={payment.justPaid !== null}
        art="paid"
        title="Payment done!"
        message={payment.justPaid ? `${payment.justPaid.facilityName}, ${formatDateTime(payment.justPaid.startAt)} is confirmed.` : ""}
        actionLabel="Great"
        onAction={payment.clearPaid}
        onClose={payment.clearPaid}
      />
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        stickySectionHeadersEnabled={false}
        SectionSeparatorComponent={() => <View style={styles.gap} />}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>My bookings</Text>
            <UsageCard limits={usage.limits} />
            {payment.error ? <StatusBanner tone="danger" message={payment.error} actionLabel="Dismiss" onAction={payment.clearError} /> : null}
            {cancelling.error ? <StatusBanner tone="danger" message={cancelling.error} actionLabel="Dismiss" onAction={cancelling.clearError} /> : null}
          </View>
        }
        ListEmptyComponent={renderEmpty()}
        refreshControl={<RefreshControl refreshing={bookings.refreshing} onRefresh={bookings.refresh} colors={[colors.primary]} tintColor={colors.primary} />}
        renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
        renderItem={({ item }) => (
          <ReservationCard
            reservation={item}
            nowMs={now}
            busy={cancelling.busyId === item.id}
            paying={payment.busyId === item.id}
            onPay={() => void payment.pay(item)}
            onOpen={() => router.push({ pathname: "/booking/[id]", params: { id: String(item.id) } })}
            onGiveUp={() => confirmGiveUp(item)}
            onElapsed={() => void bookings.refresh()}
          />
        )}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6] },
  header: { gap: space[3], marginBottom: space[3] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  section: { ...type.overline, color: colors.textMuted, textTransform: "uppercase" },
  gap: { height: space[3] },
});
