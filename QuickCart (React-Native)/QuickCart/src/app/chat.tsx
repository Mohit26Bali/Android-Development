import { useRouter } from "expo-router";
import type { ComponentRef } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChatOrderCard, ChatProductCard } from "../components/ChatCards";
import Icon from "../components/Icon";
import Mascot, { type MascotState } from "../components/Mascot";
import TypingDots from "../components/TypingDots";
import { SessionExpiredError } from "../services/api";
import {
  sendChatMessage,
  type ChatOrder,
  type ChatProduct,
  type ChatTurn,
} from "../services/chatService";
import { endSession } from "../services/session";
import { useTheme, type Theme } from "../theme";

type ChatMessage = {
  id: string;
  sender: "USER" | "AI";
  text: string;
  time: number;
  products: ChatProduct[];
  orders: ChatOrder[];
  // What we send back to the server as history (the original text)
  raw: string;
  // Set on an error bubble: the question to ask again
  retry?: string;
};

const SUGGESTIONS = [
  "Bluetooth speakers below ₹5,000",
  "Smartphones under ₹20,000",
  "Show my recent orders",
  "Laptops in stock",
];

const WELCOME: ChatMessage = {
  id: "welcome",
  sender: "AI",
  text: "Hello! I'm the QuickCart assistant 👋\n\nI can find products, check prices and stock, and show your orders. What are you looking for?",
  time: Date.now(),
  products: [],
  orders: [],
  raw: "",
};

function clock(time: number): string {
  return new Date(time).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // The robot cheers for a moment after a good answer or an item added
  const [celebrate, setCelebrate] = useState(false);
  const celebrateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cheer() {
    if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
    setCelebrate(true);
    celebrateTimer.current = setTimeout(() => setCelebrate(false), 2800);
  }

  useEffect(() => {
    return () => {
      if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
    };
  }, []);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // State updates are not instant, so this stops a double tap sending twice
  const sendingRef = useRef(false);

  async function send(text: string, isRetry = false) {
    const message = text.trim();
    if (!message || sendingRef.current) return;
    sendingRef.current = true;

    // The earlier conversation, without the welcome text and errors. On a
    // retry the question is already in the list, so it is left out here.
    const earlier = messages.filter((m) => m.raw !== "");
    const history: ChatTurn[] = (isRetry ? earlier.slice(0, -1) : earlier).map(
      (m) => ({
        role: m.sender === "USER" ? "user" : "assistant",
        content: m.raw.slice(0, 1000),
      }),
    );

    setMessages((previous) => {
      const withoutError = isRetry
        ? previous.filter((m) => m.retry === undefined)
        : previous;
      return isRetry
        ? withoutError
        : [
            ...withoutError,
            {
              id: `user-${Date.now()}`,
              sender: "USER",
              text: message,
              time: Date.now(),
              products: [],
              orders: [],
              raw: message,
            },
          ];
    });
    setInput("");
    setLoading(true);

    try {
      const answer = await sendChatMessage(message, history);
      setMessages((previous) => [
        ...previous,
        {
          id: `ai-${Date.now()}`,
          sender: "AI",
          text: answer.reply,
          time: Date.now(),
          products: answer.products,
          orders: answer.orders,
          raw: answer.reply,
        },
      ]);
      if (answer.products.length > 0 || answer.orders.length > 0) cheer();
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        await endSession();
        return;
      }
      setMessages((previous) => [
        ...previous,
        {
          id: `error-${Date.now()}`,
          sender: "AI",
          text:
            error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
          time: Date.now(),
          products: [],
          orders: [],
          raw: "",
          retry: message,
        },
      ]);
    } finally {
      sendingRef.current = false;
      setLoading(false);
    }
  }

  function openOrder(order: ChatOrder) {
    router.push({
      pathname: "/order-details",
      params: { orderId: String(order.orderId) },
    } as never);
  }

  function newChat() {
    if (sendingRef.current) return;
    setMessages([{ ...WELCOME, time: Date.now() }]);
    setInput("");
  }

  const showSuggestions = messages.length === 1;

  // How the robot feels right now
  const mascotState: MascotState = loading
    ? "thinking"
    : celebrate
      ? "success"
      : messages.length === 1
        ? "greeting"
        : "idle";

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding">
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          style={styles.headerButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Icon name="chevronLeft" size={22} color="#ffffff" />
        </Pressable>

        <View style={styles.avatar}>
          <Mascot state={mascotState} size={46} animated={false} />
        </View>

        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>QuickCart Assistant</Text>
          <Text style={styles.headerSubtitle}>
            Products, prices, stock, orders
          </Text>
        </View>

        <Pressable
          style={styles.headerButton}
          onPress={newChat}
          accessibilityRole="button"
          accessibilityLabel="New chat"
        >
          <Icon name="refresh" size={20} color="#ffffff" />
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.chatArea}
        contentContainerStyle={styles.chatContent}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() =>
          scrollRef.current?.scrollToEnd({ animated: true })
        }
      >
        {/* On a fresh chat the robot waves hello */}
        {messages.length === 1 && (
          <View style={styles.hero}>
            <Mascot state={mascotState} size={140} />
          </View>
        )}

        {messages.map((message) => {
          const isUser = message.sender === "USER";
          return (
            <View
              key={message.id}
              style={[
                styles.messageRow,
                isUser ? styles.userRow : styles.aiRow,
              ]}
            >
              {message.text !== "" && (
                <Pressable
                  // Hold a message to share or copy it
                  onLongPress={() => Share.share({ message: message.text })}
                  style={[
                    styles.bubble,
                    isUser ? styles.userBubble : styles.aiBubble,
                    message.retry !== undefined && styles.errorBubble,
                  ]}
                >
                  <Text style={[styles.text, isUser && styles.userText]}>
                    {message.text}
                  </Text>
                </Pressable>
              )}

              {message.retry !== undefined && (
                <Pressable
                  style={styles.retryButton}
                  onPress={() => send(message.retry ?? "", true)}
                  disabled={loading}
                >
                  <Icon name="refresh" size={14} color={theme.primary} />
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              )}

              {message.products.length > 0 && (
                <View style={styles.cards}>
                  {message.products.map((product) => (
                    <ChatProductCard
                      key={product.id}
                      product={product}
                      onAdded={cheer}
                    />
                  ))}
                </View>
              )}

              {message.orders.length > 0 && (
                <View style={styles.cards}>
                  {message.orders.map((order) => (
                    <ChatOrderCard
                      key={order.orderId}
                      order={order}
                      onPress={openOrder}
                    />
                  ))}
                </View>
              )}

              <Text style={styles.time}>{clock(message.time)}</Text>
            </View>
          );
        })}

        {loading && (
          <View style={styles.aiRow}>
            <View style={[styles.bubble, styles.aiBubble]}>
              <TypingDots />
            </View>
          </View>
        )}
      </ScrollView>

      {/* A bigger robot pops up while it thinks, and when it has good news.
          It never blocks taps. */}
      {(loading || celebrate) && (
        <View
          pointerEvents="none"
          style={[styles.floatingMascot, { bottom: insets.bottom + 84 }]}
        >
          <Mascot state={mascotState} size={96} />
        </View>
      )}

      {showSuggestions && (
        <View style={styles.suggestions}>
          {SUGGESTIONS.map((suggestion) => (
            <Pressable
              key={suggestion}
              style={styles.suggestion}
              onPress={() => send(suggestion)}
              accessibilityRole="button"
            >
              <Text style={styles.suggestionText}>{suggestion}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={[styles.inputBar, { paddingBottom: insets.bottom + 10 }]}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Ask about products or orders..."
          accessibilityLabel="Message"
          placeholderTextColor={theme.textMuted}
          multiline
          maxLength={500}
        />
        <Pressable
          style={[
            styles.sendButton,
            (!input.trim() || loading) && styles.sendDisabled,
          ]}
          onPress={() => send(input)}
          disabled={!input.trim() || loading}
          accessibilityRole="button"
          accessibilityLabel="Send message"
        >
          <Icon name="send" size={20} color="#ffffff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: t.bg },
    header: {
      backgroundColor: t.primary,
      paddingHorizontal: 14,
      paddingBottom: 14,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    headerButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(255,255,255,0.2)",
      alignItems: "center",
      justifyContent: "center",
    },
    avatar: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: "#ffffff",
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
    },
    floatingMascot: { position: "absolute", right: 8 },
    hero: { alignItems: "center", marginTop: 6, marginBottom: 4 },
    headerText: { flex: 1 },
    headerTitle: { color: "#ffffff", fontSize: 18, fontWeight: "bold" },
    headerSubtitle: { color: "#d9f5ef", fontSize: 12, marginTop: 2 },
    chatArea: { flex: 1 },
    chatContent: { padding: 12, paddingBottom: 20 },
    messageRow: { width: "100%", marginVertical: 6 },
    userRow: { alignItems: "flex-end" },
    aiRow: { alignItems: "flex-start" },
    bubble: {
      maxWidth: "90%",
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 16,
    },
    userBubble: { backgroundColor: t.primary, borderBottomRightRadius: 4 },
    aiBubble: {
      backgroundColor: t.surface,
      borderBottomLeftRadius: 4,
      borderWidth: 1,
      borderColor: t.border,
    },
    errorBubble: { borderColor: t.danger },
    text: { fontSize: 15, lineHeight: 22, color: t.text },
    userText: { color: "#ffffff" },
    time: {
      fontSize: 10,
      color: t.textMuted,
      marginTop: 3,
      marginHorizontal: 4,
    },
    cards: { width: "100%" },
    retryButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 6,
      paddingHorizontal: 14,
      minHeight: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: t.primary,
    },
    retryText: { color: t.primaryDark, fontWeight: "700", fontSize: 12 },
    suggestions: {
      flexDirection: "row",
      flexWrap: "wrap",
      paddingHorizontal: 12,
      paddingBottom: 6,
      gap: 8,
    },
    suggestion: {
      backgroundColor: t.primarySoft,
      borderRadius: 16,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    suggestionText: { color: t.primaryDark, fontSize: 13, fontWeight: "600" },
    inputBar: {
      flexDirection: "row",
      alignItems: "flex-end",
      backgroundColor: t.surface,
      paddingHorizontal: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: t.border,
      gap: 8,
    },
    input: {
      flex: 1,
      minHeight: 44,
      maxHeight: 100,
      backgroundColor: t.bg,
      borderRadius: 22,
      paddingHorizontal: 16,
      paddingVertical: 10,
      fontSize: 15,
      color: t.text,
    },
    sendButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: t.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    sendDisabled: { opacity: 0.45 },
  });
