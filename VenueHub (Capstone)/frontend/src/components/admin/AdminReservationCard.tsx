/**
 * AdminReservationCard.tsx: one booking in the administrator's list, with WHO booked it.
 *
 * Layer:   component
 * Uses:    StatusBadge, Button, theme, utils/bookings (status word), utils/time
 * Used by: AdminReservationsScreen
 * Why:     like the member's card, but led by the member's name, since the administrator needs to know whose booking
 *          it is. An administrator may cancel any upcoming confirmed booking at any time (no cutoff applies to
 *          them); the member is told by a notice. Past and cancelled bookings show no button. The screen asks
 *          "Are you sure?" before anything happens. The cancel is a quiet red link, not a big red button, so a long list is not
 *          a column of alarms.
 */
import { StyleSheet, Text, View } from "react-native";

import { TextLink } from "@/components/common/TextLink";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Reservation } from "@/models/booking";
import { colors, radius, space, type } from "@/theme";
import { displayStatus, hoursWord } from "@/utils/bookings";
import { formatRupees } from "@/utils/money";
import { dateKeyOf, formatDay, formatRange, parseInstant } from "@/utils/time";

interface AdminReservationCardProps {
  reservation: Reservation;
  nowMs: number;
  busy: boolean;
  onCancel: () => void;
}

export function AdminReservationCard({ reservation, nowMs, busy, onCancel }: AdminReservationCardProps) {
  const status = displayStatus(reservation, nowMs);
  const people = reservation.attendees === 1 ? "1 person" : `${reservation.attendees} people`;
  const who = reservation.memberName ?? "A member";

  return (
    <View style={styles.card} accessibilityLabel={`${who}, ${reservation.facilityName}, ${formatDay(dateKeyOf(parseInstant(reservation.startAt)))}, ${status}`}>
      <View style={styles.top}>
        <Text style={styles.who}>{who}</Text>
        <StatusBadge status={status} />
      </View>
      <Text style={styles.facility}>{reservation.facilityName}</Text>
      <Text style={styles.time}>
        {formatDay(dateKeyOf(parseInstant(reservation.startAt)))}, {formatRange(reservation.startAt, reservation.endAt)}
      </Text>
      <Text style={styles.meta}>{[people, reservation.hours > 1 ? hoursWord(reservation.hours) : null, reservation.purpose, reservation.amountPaise > 0 ? formatRupees(reservation.amountPaise) : null, reservation.note].filter(Boolean).join(" · ")}</Text>
      {status === "Confirmed" || status === "Awaiting payment" ? <TextLink label={busy ? "Cancelling..." : "Cancel booking"} tone="danger" onPress={onCancel} disabled={busy} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space[2], padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: space[2] },
  who: { ...type.subtitle, color: colors.text, flex: 1 },
  facility: { ...type.body, color: colors.text },
  time: { ...type.heading, color: colors.text },
  meta: { ...type.bodySmall, color: colors.textMuted },
});
