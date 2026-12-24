// The current time, refreshed once a minute, shared by every screen that needs it.
//
//   const now = useNow();
//   timeLeft(donation.availableUntil, now)
//
// Screens that show "2h 10m left" or "Expired" use it so they update on their own while open.
// One timer serves all of them, and it stops when no screen needs it.
import { useSyncExternalStore } from "react";

import { startOfMinute } from "../utils/format";

const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
let current = startOfMinute(Date.now());

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!timer) {
    current = startOfMinute(Date.now());
    // Check every 15 seconds; screens re-draw only when the minute has actually changed
    timer = setInterval(() => {
      const next = startOfMinute(Date.now());
      if (next !== current) {
        current = next;
        listeners.forEach((notify) => notify());
      }
    }, 15000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export const useNow = (): number => useSyncExternalStore(subscribe, () => current);
