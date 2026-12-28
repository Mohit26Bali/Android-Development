/**
 * CancelBookingSection.tsx: "Cancel this booking", at the bottom of the Change booking screen (layout only).
 *
 * Layer:   screen (a part of EditBookingForm)
 * Uses:    hooks/useCancelReservation, components (Button, StatusBanner), utils (bookings, money, time), react-native's Alert
 * Used by: screens/EditBookingForm
 * Why:     cancelling used to be a red button on every booking card. It lives here now, one tap deeper and in the one place
 *          that explains it: free until the cutoff (a time, in words), and for a paid booking the refund is named in the
 *          question ("Rs 600 will be refunded"). It asks "Are you sure?" with the destructive choice in red. After the
 *          cutoff the section just says so. If the server refuses, the screen stays and shows the reason; on success it
 *          closes and My bookings (which reloads whenever it is shown) no longer lists it as upcoming.
 */
import { Alert, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { StatusBanner } from "@/components/common/StatusBanner";
import { useCancelReservation } from "@/hooks/useCancelReservation";
import { Reservation } from "@/models/booking";
import { colors, space, type } from "@/theme";
import { canCancel } from "@/utils/bookings";
import { formatRupees } from "@/utils/money";
import { formatDateTime } from "@/utils/time";

export function CancelBookingSection({ reservation, onCancelled }: { reservation: Reservation; onCancelled: () => void }) {
  const cancelling = useCancelReservation((succeeded) => {
    if (succeeded) onCancelled();
  });
  const open = canCancel(reservation, Date.now());
  const refund = reservation.amountPaise > 0 ? ` ${formatRupees(reservation.amountPaise)} will be refunded.` : "";

  function confirm() {
    Alert.alert("Cancel this booking?", `${reservation.facilityName}, ${formatDateTime(reservation.startAt)}. The slot becomes free for others.${refund}`, [
      { text: "Keep booking", style: "cancel" },
      { text: "Cancel booking", style: "destructive", onPress: () => void cancelling.cancel(reservation.id) },
    ]);
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Cancel this booking</Text>
      {open ? (
        <>
          <Text style={styles.quiet}>Free until {reservation.cancelBy ? formatDateTime(reservation.cancelBy) : "the cutoff"}.{refund}</Text>
          {cancelling.error ? <StatusBanner tone="danger" message={cancelling.error} actionLabel="Dismiss" onAction={cancelling.clearError} /> : null}
          <Button label="Cancel booking" variant="danger" onPress={confirm} loading={cancelling.busyId === reservation.id} />
        </>
      ) : (
        <Text style={styles.quiet}>Cancelling closed {reservation.cancelBy ? `at ${formatDateTime(reservation.cancelBy)}` : "before the start"}.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[3] },
  heading: { ...type.heading, color: colors.text },
  quiet: { ...type.body, color: colors.textMuted },
});
