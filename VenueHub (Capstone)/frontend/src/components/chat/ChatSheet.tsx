/**
 * ChatSheet.tsx: the chat panel: a header with the assistant, the conversation, quick questions, and the box to type in.
 *
 * Layer:   component (it keeps only what is typed; the conversation belongs to the caller)
 * Uses:    BottomSheet, Mascot, ChatMessage, TypingDots, theme
 * Used by: navigation/ChatLauncher
 * Why:     a bottom sheet keeps the app visible behind it, so the member never feels sent to another screen. It opens with a greeting and
 *          four quick questions (the chips go away once the conversation starts). The list scrolls to the newest message. A line under
 *          the box says what it can and cannot do, so nobody expects it to book for them.
 */
import { ComponentRef, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";

import { BottomSheet } from "@/components/common/BottomSheet";
import { Icon } from "@/components/common/Icon";
import { ChatBookingCard, ChatFacilityCard, ChatMessage as Message } from "@/models/chat";
import { colors, radius, space, TOUCH_MIN, type } from "@/theme";
import { ChatMessage } from "./ChatMessage";
import { Mascot } from "./Mascot";
import { TypingDots } from "./TypingDots";

const CHIPS: { label: string; text: string; fill?: boolean }[] = [
  { label: "My next booking", text: "When is my next booking, and is it paid?" },
  { label: "Best rated places", text: "Which facilities are rated best?" },
  { label: "Summarise reviews", text: "Summarise the reviews for ", fill: true },
  { label: "Free tomorrow", text: "What is free tomorrow evening at ", fill: true },
  { label: "Cancellation rules", text: "What are the cancellation rules?" },
];

interface Props {
  visible: boolean;
  greeting: string;
  messages: Message[];
  thinking: boolean;
  onSend: (text: string) => void;
  onRetry: () => void;
  onClear: () => void;
  onOpenBooking: (card: ChatBookingCard) => void;
  onOpenFacility: (card: ChatFacilityCard) => void;
  onClose: () => void;
}

export function ChatSheet(p: Props) {
  const { height } = useWindowDimensions();
  const list = useRef<FlatList<Message>>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState("");

  useEffect(() => {
    if (p.visible) setTimeout(() => list.current?.scrollToEnd({ animated: true }), 120);
  }, [p.visible, p.messages.length, p.thinking]);

  function submit(value: string) {
    if (!value.trim() || p.thinking) return;
    p.onSend(value);
    setText("");
  }

  return (
    <BottomSheet visible={p.visible} onClose={p.onClose}>
      <View style={[styles.panel, { height: Math.round(height * 0.78) }]}>
        <View style={styles.header}>
          <Mascot state={p.thinking ? "thinking" : "idle"} size={46} />
          <View style={styles.headerText}>
            <Text style={styles.title}>VenueHub assistant</Text>
            <Text style={styles.sub}>Powered by AI</Text>
          </View>
          {p.messages.length > 0 ? <Pressable accessibilityRole="button" onPress={p.onClear} hitSlop={8}><Text style={styles.clear}>Clear</Text></Pressable> : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Close the assistant" onPress={p.onClose} hitSlop={8} style={styles.close}><Icon name="x" size={22} color={colors.textMuted} /></Pressable>
        </View>

        <FlatList
          ref={list}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          data={p.messages}
          keyExtractor={(m) => String(m.id)}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.hello}>
              <View style={styles.helloBot}><Text style={styles.helloText}>{p.greeting}</Text></View>
            </View>
          }
          ListFooterComponent={p.thinking ? <View style={styles.typing}><TypingDots /></View> : undefined}
          renderItem={({ item }) => <ChatMessage message={item} onOpenBooking={p.onOpenBooking} onOpenFacility={p.onOpenFacility} onRetry={p.onRetry} />}
          ItemSeparatorComponent={() => <View style={{ height: space[3] }} />}
        />

        {p.messages.length === 0 ? (
          <View style={styles.chips}>
            {CHIPS.map((c) => (
              <Pressable key={c.label} accessibilityRole="button" style={styles.chip} onPress={() => (c.fill ? (setText(c.text), input.current?.focus()) : submit(c.text))}>
                <Text style={styles.chipText}>{c.label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.inputRow}>
          <TextInput
            ref={input}
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Ask about bookings or reviews"
            placeholderTextColor={colors.textMuted}
            maxLength={500}
            returnKeyType="send"
            onSubmitEditing={() => submit(text)}
            accessibilityLabel="Your question"
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!text.trim() || p.thinking} onPress={() => submit(text)} style={[styles.send, (!text.trim() || p.thinking) && styles.sendOff]}>
            <Icon name="chevron-right" size={24} color={colors.onPrimary} />
          </Pressable>
        </View>
        <Text style={styles.note}>I can look things up. I can't book, cancel or pay for you.</Text>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  panel: { paddingHorizontal: space[4], paddingBottom: space[3] },
  header: { flexDirection: "row", alignItems: "center", gap: space[3], paddingBottom: space[3], borderBottomWidth: 1, borderBottomColor: colors.border },
  headerText: { flex: 1 },
  title: { ...type.heading, color: colors.text },
  sub: { ...type.caption, color: colors.textMuted },
  clear: { ...type.label, color: colors.textMuted },
  close: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  list: { flex: 1 },
  listContent: { paddingVertical: space[3] },
  hello: { marginBottom: space[3] },
  helloBot: { alignSelf: "flex-start", maxWidth: "88%", backgroundColor: colors.surfaceSunken, borderRadius: radius.lg, borderBottomLeftRadius: radius.sm, padding: space[3] },
  helloText: { ...type.body, fontSize: 15, lineHeight: 21, color: colors.text },
  typing: { alignSelf: "flex-start", marginTop: space[2], backgroundColor: colors.surfaceSunken, borderRadius: radius.lg, paddingHorizontal: space[3] },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space[2], paddingBottom: space[3] }, // stacked, never a sideways scroll
  chip: { minHeight: 36, justifyContent: "center", paddingHorizontal: space[3], borderRadius: radius.full, backgroundColor: colors.primaryTint },
  chipText: { ...type.label, color: colors.primary },
  inputRow: { flexDirection: "row", alignItems: "center", gap: space[2] },
  input: { flex: 1, minHeight: TOUCH_MIN, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.surface, paddingHorizontal: space[4], paddingVertical: 0, fontFamily: type.body.fontFamily, fontSize: 14, color: colors.text },
  send: { width: TOUCH_MIN, height: TOUCH_MIN, borderRadius: radius.full, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  sendOff: { opacity: 0.4 },
  note: { ...type.caption, color: colors.textMuted, textAlign: "center", marginTop: space[2] },
});
