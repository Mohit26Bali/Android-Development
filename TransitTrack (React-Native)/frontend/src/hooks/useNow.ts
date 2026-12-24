import { useEffect, useState } from "react";

/** The current time, refreshed every few seconds, so "3 min ago" stays true while a screen is open. */
export function useNow(everyMs = 5000): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}
