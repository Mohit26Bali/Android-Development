/**
 * chatService.ts: sends a question to the assistant.
 *
 * Layer:   service
 * Uses:    api.ts, models/chat.ts
 * Used by: useChat
 * Why:     the question and the last few turns go to OUR backend, which asks the model. The AI key never reaches the app. The
 *          backend knows who is asking from the login token, so the assistant can only ever see this member's bookings.
 */
import { ChatAnswer, ChatTurn } from "../models/chat";
import { request } from "./api";
import { facilityPhotoUri } from "./facilityService";

const ASSISTANT_TIMEOUT_MS = 45000; // a model can take a while, and may call several tools

export async function sendChat(message: string, history: ChatTurn[]): Promise<ChatAnswer> {
  const answer = await request<{ reply?: string; bookings?: ChatAnswer["bookings"]; facilities?: (Omit<ChatAnswer["facilities"][number], "photoUri"> & { photoUrl: string | null })[] }>("POST", "/chat", { message, history: history.slice(-8) }, ASSISTANT_TIMEOUT_MS);
  const facilities = (answer.facilities ?? []).map(({ photoUrl, ...rest }) => ({ ...rest, photoUri: facilityPhotoUri(photoUrl) }));
  return { reply: answer.reply ?? "", bookings: answer.bookings ?? [], facilities };
}
