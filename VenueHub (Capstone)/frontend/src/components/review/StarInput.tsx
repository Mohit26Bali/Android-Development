/**
 * StarInput.tsx: five tappable stars to choose a rating.
 *
 * Layer:   component
 * Uses:    Star, PressScale, theme
 * Used by: ReviewSheet
 * Why:     each star is a 48-point touch target, announced as "3 stars", with the chosen one selected. Tapping gives a click.
 */
import { StyleSheet, View } from "react-native";

import { Star } from "@/components/common/Star";
import { PressScale } from "@/components/motion/PressScale";
import { space, TOUCH_MIN } from "@/theme";

export function StarInput({ value, onChange }: { value: number; onChange: (stars: number) => void }) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {[1, 2, 3, 4, 5].map((n) => (
        <PressScale
          key={n}
          scaleTo={0.85}
          feel="select"
          accessibilityRole="radio"
          accessibilityState={{ selected: n === value }}
          accessibilityLabel={`${n} ${n === 1 ? "star" : "stars"}`}
          onPress={() => onChange(n)}
          style={styles.star}
        >
          <Star filled={n <= value} size={34} />
        </PressScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space[1], justifyContent: "center" },
  star: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: "center", justifyContent: "center" },
});
