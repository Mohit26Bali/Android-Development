/**
 * ReservationCard.tsx: one booking in My bookings.
 *
 * Layer:   component
 * Uses:    StatusBadge, PayCountdown, Button, TextLink, Icon, theme, utils/bookings, utils/money, utils/time
 * Used by: MyBookingsScreen
 * Why:     time first (date, then the range), then who and how many. A CONFIRMED booking is one tappable card (with a chevron,
 *          because tapping opens a screen): that screen is where it is changed, moved or cancelled, so the list is not a wall
 *          of buttons. A booking awaiting payment keeps its one primary action, Pay, with a live countdown, and a quiet red
 *          "Give up" link. The marigold bar on the left edge is the design system's "yours": a slot that is yours or is held
 *          for you; it appears on those two states only and is never the only signal (the status word is always there).
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { Icon } from "@/components/common/Icon";
import { StatusBadge } from "@/components/common/StatusBadge";
import { TextLink } from "@/components/common/TextLink";
import { Reservation } from "@/models/booking";
import { colors, pressedBackground, radius, ripple, space, type } from "@/theme";
import { canCancel, displayStatus, hoursWord } from "@/utils/bookings";
import { formatRupees } from "@/utils/money";
import { dateKeyOf, formatDateTime, formatDay, formatRange, parseInstant } from "@/utils/time";
import { PayCountdown } from "./PayCountdown";

interface ReservationCardProps {
  reservation: Reservation;
  nowMs: number;
  /** True while this booking is being given up. */
  busy: boolean;
  /** True while a payment for this booking is being started. */
  paying: boolean;
  onPay: () => void;
  /** Opens the Change booking screen (confirmed bookings). */
  onOpen: () => void;
  onGiveUp: () => void;
  /** The payment countdown reached zero: the screen reloads the list. */
  onElapsed: () => void;
}

export function ReservationCard({ reservation, nowMs, busy, paying, onPay, onOpen, onGiveUp, onElapsed }: ReservationCardProps) {
  const status = displayStatus(reservation, nowMs);
  const people = reservation.attendees === 1 ? "1 person" : `${reservation.attendees} people`;
  const yours = status === "Confirmed" || status === "Awaiting payment";
  const openable = status === "Confirmed";
  const meta = [people, reservation.hours > 1 ? hoursWord(reservation.hours) : null, reservation.purpose, reservation.amountPaise > 0 ? formatRupees(reservation.amountPaise) : null, reservation.note].filter(Boolean).join(" · ");

  const content = (
    <>
      {yours ? <View style={styles.yours} /> : null}
      <View style={styles.top}>
        <Text style={styles.name}>{reservation.facilityName}</Text>
        <StatusBadge status={status} />
      </View>
      <View style={styles.timeRow}>
        <View style={styles.flex}>
          <Text style={styles.day}>{formatDay(dateKeyOf(parseInstant(reservation.startAt)))}</Text>
          <Text style={styles.time}>{formatRange(reservation.startAt, reservation.endAt)}</Text>
        </View>
        {openable ? <Icon name="chevron-right" size={24} color={colors.textMuted} /> : null}
      </View>
      <Text style={styles.meta}>{meta}</Text>

      {status === "Awaiting payment" && reservation.payBy ? (
        <>
          <PayCountdown payBy={reservation.payBy} onElapsed={onElapsed} />
          <Button label={`Pay ${formatRupees(reservation.amountPaise)}`} onPress={onPay} loading={paying} disabled={busy} />
          <TextLink label="Give up this booking" tone="danger" onPress={onGiveUp} disabled={busy || paying} />
        </>
      ) : null}

      {openable && reservation.cancelBy ? (
        <Text style={styles.deadline}>
          {canCancel(reservation, nowMs) ? `Change or cancel for free until ${formatDateTime(reservation.cancelBy)}` : `Cancellation closed at ${formatDateTime(reservation.cancelBy)}`}
        </Text>
      ) : null}
    </>
  );

  if (!openable) {
    return (
      <View style={styles.card} accessibilityLabel={`${reservation.facilityName}, ${formatDateTime(reservation.startAt)}, ${status}`}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${reservation.facilityName}, ${formatDateTime(reservation.startAt)}, ${status}`}
      accessibilityHint="Opens the booking, where you can change, move or cancel it"
      onPress={onOpen}
      android_ripple={ripple}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: space[2], padding: space[4], paddingLeft: space[4] + 4, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" },
  pressed: { backgroundColor: pressedBackground },
  yours: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4, backgroundColor: colors.accent },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: space[2] },
  timeRow: { flexDirection: "row", alignItems: "center", gap: space[2] },
  flex: { flex: 1 },
  name: { ...type.subtitle, color: colors.text, flex: 1 },
  day: { ...type.bodySmall, color: colors.textMuted },
  time: { ...type.heading, color: colors.text },
  meta: { ...type.bodySmall, color: colors.textMuted },
  deadline: { ...type.bodySmall, color: colors.textMuted, marginTop: space[1] },
});
