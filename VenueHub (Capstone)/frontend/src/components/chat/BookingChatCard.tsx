/**
 * BookingChatCard.tsx: a booking shown as a small ticket under an assistant answer.
 *
 * Layer:   component
 * Uses:    StatusBadge, PressScale, theme, utils (time, money, bookings' DisplayStatus type)
 * Used by: ChatMessage
 * Why:     the numbers on it (time, status, price) come from the database through the assistant's tool, not from the model's words.
 *          Tapping it opens the booking.
 */
import { StyleSheet, Text, View } from "react-native";

import { StatusBadge } from "@/components/common/StatusBadge";
import { PressScale } from "@/components/motion/PressScale";
import { ChatBookingCard } from "@/models/chat";
import { colors, radius, space, type } from "@/theme";
import { DisplayStatus } from "@/utils/bookings";
import { formatRupees } from "@/utils/money";
import { formatDateTime, formatTime, parseInstant } from "@/utils/time";

function statusOf(card: ChatBookingCard): DisplayStatus {
  if (card.status === "PENDING_PAYMENT") return "Awaiting payment";
  if (card.status === "CANCELLED") return "Cancelled";
  if (card.status === "EXPIRED") return "Expired";
  return parseInstant(card.endAt) < Date.now() ? "Past" : "Confirmed";
}

export function BookingChatCard({ card, onPress }: { card: ChatBookingCard; onPress: () => void }) {
  const status = statusOf(card);
  return (
    <PressScale
      wrapperStyle={styles.wrap}
      scaleTo={0.98}
      feel="light"
      accessibilityRole="button"
      accessibilityLabel={`${card.facility}, ${formatDateTime(card.startAt)}, ${status}. Opens the booking`}
      onPress={onPress}
      style={styles.card}
    >
      <View style={styles.stripe} />
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>{card.facility}</Text>
        <Text style={styles.meta}>{formatDateTime(card.startAt)} to {formatTime(card.endAt)}</Text>
        <View style={styles.bottom}>
          <StatusBadge status={status} />
          <Text style={styles.price}>{card.amountPaise === 0 ? "Free" : formatRupees(card.amountPaise)}</Text>
        </View>
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "stretch" }, // the animated wrapper must fill the column too, or the card shrinks to nothing
  card: { alignSelf: "stretch", flexDirection: "row", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" },
  stripe: { width: 5, backgroundColor: colors.highlight },
  body: { flex: 1, gap: 2, padding: space[3] },
  title: { ...type.subtitle, color: colors.text },
  meta: { ...type.bodySmall, color: colors.textMuted },
  bottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: space[1] },
  price: { ...type.label, color: colors.text },
});
