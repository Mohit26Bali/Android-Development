// One reservation in "My reservations": the reference, status, what was reserved and where to collect it.
import { StyleSheet, Text, View } from "react-native";

import { useCancelReservation } from "../../hooks/useCancelReservation";
import { Reservation } from "../../models/reservation";
import { spacing, theme, typography } from "../../theme";
import { CATEGORY_LABELS } from "../../utils/categories";
import { quantityLabel } from "../../utils/donations";
import { formatDateTime } from "../../utils/format";
import { Button } from "../common/Button";
import { Card } from "../common/Card";
import { StatusBadge } from "../common/StatusBadge";

const STATE_WORDS = { RESERVED: "waiting for pickup", COMPLETED: "collected", CANCELLED: "cancelled" } as const;

interface ReservationCardProps {
  reservation: Reservation;
  onPress: () => void;
  onChanged: () => void; // called after a cancel, so the list reloads
}

export function ReservationCard({ reservation, onPress, onChanged }: ReservationCardProps) {
  const { donation } = reservation;
  const { cancelling, confirm } = useCancelReservation(reservation.id, onChanged);

  return (
    <Card onPress={onPress} accessibilityLabel={`Reservation ${reservation.reference}, ${donation.title}, ${STATE_WORDS[reservation.status]}`}>
      <View style={styles.top}>
        <Text style={styles.reference}>{reservation.reference}</Text>
        <StatusBadge status={reservation.status} />
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {donation.title}
      </Text>
      <Text style={styles.line}>
        {quantityLabel(donation)}  ·  {CATEGORY_LABELS[donation.category]}  ·  from {donation.donorName}
      </Text>
      <Text style={styles.line} numberOfLines={1}>
        Pickup: {donation.pickupLocation}
      </Text>
      <Text style={styles.small}>Reserved {formatDateTime(reservation.reservedAt)}</Text>
      {reservation.pickupNote ? <Text style={styles.small}>Your note: {reservation.pickupNote}</Text> : null}
      {/* Only until the food is collected: after that there is nothing left to give back */}
      {reservation.status === "RESERVED" ? (
        <Button title="Cancel reservation" variant="secondary" onPress={confirm} loading={cancelling} style={styles.cancel} />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  reference: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.bold, letterSpacing: 1, color: theme.colors.textSecondary },
  title: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  line: { fontSize: typography.fontSize.base, color: theme.colors.textPrimary },
  cancel: { marginTop: spacing.sm },
  small: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary, marginTop: spacing.xxs },
});
