import type { Live } from "../../models/live";
import { distanceText } from "../../utils/place";

const CLOSE = 250; // metres

/** The one thing a waiting resident wants to know. */
export function liveTitle(live: Live): string {
  if (live.state === "LOST") {
    const minutes = Math.max(1, Math.round((live.secondsAgo ?? 60) / 60));
    return `Last seen ${minutes} min ago`;
  }
  if (live.stopsBefore === null) return "On the way";
  if (live.stopsBefore > 0) return live.stopsBefore === 1 ? "1 stop before you" : `${live.stopsBefore} stops before you`;
  return live.metres !== null && live.metres < CLOSE ? "Almost at your door" : "You are next";
}

export function liveDetail(live: Live, name: string): string {
  const where = live.metres === null ? "is on the way" : `is ${distanceText(live.metres)} away`;
  return live.state === "LOST" ? `${name} has no connection right now.` : `${name} ${where}${live.metres === null ? "" : ", in a straight line"}.`;
}
