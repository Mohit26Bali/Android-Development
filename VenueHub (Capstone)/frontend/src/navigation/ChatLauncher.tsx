/**
 * ChatLauncher.tsx: the assistant for members: the floating button and the chat sheet it opens.
 *
 * Layer:   navigation
 * Uses:    hooks/useChat, components/chat (FloatingAssistant, ChatSheet), expo-router (to open a booking or a facility)
 * Used by: RoleTabs (members only)
 * Why:     it lives with the tabs, so it floats over the Facilities, My bookings and Account tabs and keeps the conversation while the member
 *          moves between them. Opening a card from an answer closes the sheet first, then goes there. Administrators never see it.
 */
import { useRouter } from "expo-router";
import { useState } from "react";

import { ChatSheet } from "@/components/chat/ChatSheet";
import { FloatingAssistant } from "@/components/chat/FloatingAssistant";
import { GREETING, useChat } from "@/hooks/useChat";

export function ChatLauncher() {
  const router = useRouter();
  const chat = useChat();
  const [open, setOpen] = useState(false);

  function goTo(action: () => void) {
    setOpen(false);
    setTimeout(action, 280); // let the sheet slide away first
  }

  return (
    <>
      {open ? null : <FloatingAssistant mood={chat.thinking ? "thinking" : "idle"} onPress={() => setOpen(true)} />}
      <ChatSheet
        visible={open}
        greeting={GREETING}
        messages={chat.messages}
        thinking={chat.thinking}
        onSend={(text) => void chat.send(text)}
        onRetry={() => void chat.retry()}
        onClear={chat.clear}
        onOpenBooking={(card) => goTo(() => router.push({ pathname: "/booking/[id]", params: { id: String(card.id) } }))}
        onOpenFacility={(card) => goTo(() => router.push({ pathname: "/facility/[id]", params: { id: String(card.id) } }))}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
