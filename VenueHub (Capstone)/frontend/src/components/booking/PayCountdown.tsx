/**
 * PayCountdown.tsx: "Pay within 09:41 or the slot is released", ticking once a second.
 *
 * Layer:   component (it owns its own one-second timer, so only this line redraws, not the whole list)
 * Uses:    theme, utils/bookings (the mm:ss text), utils/time
 * Used by: ReservationCard
 * Why:     the countdown used to live in the screen, which redrew every booking card each second. Here only this small text
 *          redraws. When it reaches zero it says so and tells the screen once (`onElapsed`), which reloads the list; the
 *          server releases the slot a moment later.
 */
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text } from "react-native";

import { colors, space, type } from "@/theme";
import { countdownText } from "@/utils/bookings";
import { parseInstant } from "@/utils/time";

const secondsLeft = (payBy: string) => Math.max(0, Math.floor((parseInstant(payBy) - Date.now()) / 1000));

export function PayCountdown({ payBy, onElapsed }: { payBy: string; onElapsed: () => void }) {
  const [left, setLeft] = useState(() => secondsLeft(payBy));
  const elapsed = useRef(onElapsed);
  elapsed.current = onElapsed;

  useEffect(() => {
    setLeft(secondsLeft(payBy));
    const timer = setInterval(() => {
      const next = secondsLeft(payBy);
      setLeft(next);
      if (next === 0) {
        clearInterval(timer);
        elapsed.current();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [payBy]);

  return (
    <Text style={styles.text} accessibilityLiveRegion="polite">
      {left > 0 ? `Pay within ${countdownText(left)} or the slot is released` : "Time is up. The slot is being released."}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { ...type.label, color: colors.info, marginTop: space[1] },
});
