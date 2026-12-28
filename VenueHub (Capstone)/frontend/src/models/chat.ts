/**
 * chat.ts: the assistant's messages and the cards under its answers (types only).
 *
 * Layer:   model
 * Used by: chatService, useChat, the chat components
 * Why:     matches the backend's ChatRequest and ChatResponse. The cards come from the database through the assistant's tools, never
 *          from the model's own words, so a booking or a rating on a card is always real.
 */
export interface ChatBookingCard {
  id: number;
  facilityId: number;
  facility: string;
  startAt: string;
  endAt: string;
  status: "CONFIRMED" | "PENDING_PAYMENT" | "CANCELLED" | "EXPIRED";
  hours: number;
  amountPaise: number;
}

export interface ChatFacilityCard {
  id: number;
  name: string;
  type: "COURT" | "HALL" | "ROOM";
  location: string;
  pricePerHourPaise: number;
  averageRating: number;
  ratingCount: number;
  /** The full address of the photo, or null (then the drawing for the type is shown). */
  photoUri: string | null;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatAnswer {
  reply: string;
  bookings: ChatBookingCard[];
  facilities: ChatFacilityCard[];
}

/** One message on the screen. `failed` marks an assistant bubble that is an error (with a retry). */
export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  bookings?: ChatBookingCard[];
  facilities?: ChatFacilityCard[];
  failed?: boolean;
}
