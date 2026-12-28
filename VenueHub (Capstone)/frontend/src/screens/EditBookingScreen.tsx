/**
 * EditBookingScreen.tsx: "Change booking": a member changes who is coming, or moves the booking (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useReservation, components (BackButton, EmptyState, RowSkeleton, ScreenContainer), EditBookingForm,
 *          expo-router (the id in the address, going back), utils (time, bookings)
 * Used by: app/(app)/booking/[id].tsx, the route "/booking/7"; opened from "Change booking" on a booking card
 * Why:     it loads the member's booking and shows what it is (facility, day, time, length), then the form. Only a
 *          CONFIRMED booking that has not started can be changed: an unpaid one must be paid first, and a cancelled, expired
 *          or past one is final, so for those the screen says so instead of showing a form the server would refuse.
 *          After a move the screen closes and My bookings (which reloads whenever it is shown) shows the new time.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { BackButton } from "@/components/common/BackButton";
import { EmptyState } from "@/components/common/EmptyState";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { useReservation } from "@/hooks/useReservation";
import { colors, radius, space, type } from "@/theme";
import { displayStatus, hoursWord } from "@/utils/bookings";
import { dateKeyOf, formatDay, formatRange, parseInstant } from "@/utils/time";
import { EditBookingForm } from "./EditBookingForm";

export function EditBookingScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { reservation, loading, error, reload } = useReservation(Number(id));

  function renderBody() {
    if (loading) return <RowSkeleton />;
    if (error) return <EmptyState illustration="offline" title="We could not open this booking" message={error} actionLabel="Try again" onAction={reload} />;
    if (!reservation) return <EmptyState illustration="offline" title="Booking not found" message="It may have been removed." actionLabel="Go back" onAction={() => router.back()} />;
    const status = displayStatus(reservation, Date.now());
    if (status !== "Confirmed") {
      const why = status === "Awaiting payment" ? "Pay for this booking first, then it can be changed." : `This booking is ${status.toLowerCase()}, so it can no longer be changed.`;
      return <EmptyState illustration="offline" title="Cannot be changed" message={why} actionLabel="Go back" onAction={() => router.back()} />;
    }
    return (
      <View style={styles.gap}>
        <View style={styles.summary}>
          <Text style={styles.facility}>{reservation.facilityName}</Text>
          <Text style={styles.day}>{formatDay(dateKeyOf(parseInstant(reservation.startAt)))}</Text>
          <Text style={styles.time}>{formatRange(reservation.startAt, reservation.endAt)}</Text>
          {reservation.hours > 1 ? <Text style={styles.meta}>{hoursWord(reservation.hours)}</Text> : null}
        </View>
        <EditBookingForm reservation={reservation} onMoved={() => router.back()} />
      </View>
    );
  }

  return (
    <ScreenContainer>
      <BackButton onPress={() => router.back()} />
      <Text style={styles.title}>Change booking</Text>
      {renderBody()}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { ...type.display, color: colors.text },
  gap: { gap: space[6] },
  summary: { gap: 2, padding: space[3], borderRadius: radius.md, backgroundColor: colors.primaryTint },
  facility: { ...type.body, color: colors.text },
  day: { ...type.bodySmall, color: colors.textMuted },
  time: { ...type.display, color: colors.primary },
  meta: { ...type.bodySmall, color: colors.textMuted },
});
