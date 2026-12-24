import type { Ride, RideEnd, Verdict } from "../../models/ride";

/** What is going on, in one sentence, for the person sharing. */
export function rideSentence(ride: Ride, offline: boolean): string {
  if (offline) return "No connection. Your phone keeps trying.";
  const trouble = ride.verdict ? troubles[ride.verdict] : null;
  if (trouble) return trouble;
  if (ride.visible) return "People waiting for this bus can see it.";
  if (ride.visibleAfterStop) return `Others see the bus once it has passed ${ride.visibleAfterStop}. That keeps the place where you got on private.`;
  return "Finding out where you are.";
}

const troubles: Record<Verdict, string | null> = {
  ON_ROUTE: null,
  TOO_VAGUE: "Your position is not exact enough yet. It is better near a window.",
  OFF_ROUTE: "You are not on this route's road. Sharing stops by itself if that stays so.",
  WRONG_WAY: "This bus seems to go the other way. Did you choose the right route?",
  TOO_FAST: "Your position jumped. Waiting for the next one.",
};

export const endText: Record<RideEnd, { title: string; text: string }> = {
  ARRIVED: { title: "You have arrived", text: "Sharing stopped by itself at your stop." },
  STOPPED: { title: "Sharing stopped", text: "Nobody can see your bus through you any more." },
  LEFT_ROUTE: { title: "Sharing stopped", text: "You left the route, so your position is no longer sent." },
  TOO_LONG: { title: "Sharing stopped", text: "A ride is shared for three hours at most." },
  REPLACED: { title: "Sharing stopped", text: "You started sharing on another phone." },
};
