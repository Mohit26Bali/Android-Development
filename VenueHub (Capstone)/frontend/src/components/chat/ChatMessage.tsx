/**
 * ChatMessage.tsx: one message: the member's in a teal bubble on the right, the assistant's on the left with its face and any cards.
 *
 * Layer:   component
 * Uses:    Mascot, BookingChatCard, FacilityChatCard, FadeInUp, theme
 * Used by: ChatSheet
 * Why:     replies are plain sentences; the booking and facility cards under them are drawn from real data. An error reply is red
 *          with a "Try again" link and a sorry face. Each message eases in so the conversation feels alive.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { FadeInUp } from "@/components/motion/FadeInUp";
import { ChatBookingCard, ChatFacilityCard, ChatMessage as Message } from "@/models/chat";
import { colors, radius, space, type } from "@/theme";
import { BookingChatCard } from "./BookingChatCard";
import { FacilityChatCard } from "./FacilityChatCard";
import { Mascot } from "./Mascot";

interface Props {
  message: Message;
  onOpenBooking: (card: ChatBookingCard) => void;
  onOpenFacility: (card: ChatFacilityCard) => void;
  onRetry: () => void;
}

export function ChatMessage({ message, onOpenBooking, onOpenFacility, onRetry }: Props) {
  if (message.role === "user") {
    return (
      <FadeInUp distance={10} style={styles.userRow}>
        <View style={styles.user}><Text style={styles.userText}>{message.text}</Text></View>
      </FadeInUp>
    );
  }
  return (
    <FadeInUp distance={10} style={styles.botRow}>
      <View style={styles.avatar}><Mascot state={message.failed ? "sorry" : "idle"} size={34} animated={false} /></View>
      <View style={styles.botColumn}>
        <View style={[styles.bot, message.failed && styles.failed]}>
          <Text style={[styles.botText, message.failed && styles.failedText]}>{message.text}</Text>
          {message.failed ? (
            <Pressable accessibilityRole="button" onPress={onRetry} hitSlop={8}><Text style={styles.retry}>Try again</Text></Pressable>
          ) : null}
        </View>
        {message.bookings?.map((card) => <BookingChatCard key={card.id} card={card} onPress={() => onOpenBooking(card)} />)}
        {message.facilities?.map((card) => <FacilityChatCard key={card.id} card={card} onPress={() => onOpenFacility(card)} />)}
      </View>
    </FadeInUp>
  );
}

const styles = StyleSheet.create({
  userRow: { alignItems: "flex-end" },
  user: { maxWidth: "82%", backgroundColor: colors.primary, borderRadius: radius.lg, borderBottomRightRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: space[2] },
  userText: { ...type.body, fontSize: 15, lineHeight: 21, color: colors.onPrimary },
  botRow: { flexDirection: "row", gap: space[2], alignItems: "flex-end" },
  avatar: { width: 34, height: 34 },
  botColumn: { flex: 1, gap: space[2], alignItems: "flex-start", paddingRight: space[4] },
  bot: { backgroundColor: colors.surfaceSunken, borderRadius: radius.lg, borderBottomLeftRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: space[2], gap: space[1] },
  botText: { ...type.body, fontSize: 15, lineHeight: 21, color: colors.text },
  failed: { backgroundColor: colors.dangerTint },
  failedText: { color: colors.danger },
  retry: { ...type.label, color: colors.danger, textDecorationLine: "underline" },
});
