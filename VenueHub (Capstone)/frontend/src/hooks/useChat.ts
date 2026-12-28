/**
 * useChat.ts: the conversation with the assistant: the messages, sending a question, retrying, clearing.
 *
 * Layer:   hook
 * Uses:    services/chatService
 * Used by: navigation/ChatLauncher
 * Why:     the conversation lives as long as the signed-in tabs do, so closing the sheet and opening it again keeps it. Only the
 *          last 8 turns go to the server (it needs a little memory, not a whole transcript). A failure becomes a red assistant bubble
 *          with the reason in words, and "Try again" asks the same question once more.
 */
import { useCallback, useRef, useState } from "react";

import { ChatMessage, ChatTurn } from "../models/chat";
import { errorMessage } from "../services/ApiError";
import { sendChat } from "../services/chatService";

export const GREETING = "Hi! I can tell you about your bookings, summarise reviews and check free times. What would you like to know?";

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const nextId = useRef(1);
  const busy = useRef(false);
  const lastQuestion = useRef("");

  const messagesRef = useRef<ChatMessage[]>([]);

  function update(next: ChatMessage[]) {
    messagesRef.current = next;
    setMessages(next);
  }

  const ask = useCallback(async (question: string, keepUserBubble: boolean) => {
    const text = question.trim();
    if (!text || busy.current) return;
    busy.current = true;
    lastQuestion.current = text;
    // the history is what was said BEFORE this question; error bubbles are not part of the conversation
    const settled = messagesRef.current.filter((m) => !m.failed);
    const history: ChatTurn[] = settled.map((m) => ({ role: m.role, content: m.text }));
    update(keepUserBubble ? settled : [...settled, { id: nextId.current++, role: "user", text }]);
    setThinking(true);
    try {
      const answer = await sendChat(text, history);
      update([...messagesRef.current, { id: nextId.current++, role: "assistant", text: answer.reply, bookings: answer.bookings, facilities: answer.facilities }]);
    } catch (e) {
      update([...messagesRef.current, { id: nextId.current++, role: "assistant", text: errorMessage(e), failed: true }]);
    } finally {
      busy.current = false;
      setThinking(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    messages,
    thinking,
    send: (question: string) => ask(question, false),
    retry: () => ask(lastQuestion.current, true),
    clear: () => update([]),
  };
}
