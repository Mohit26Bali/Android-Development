/**
 * StepIndicator.tsx: "Step 2 of 3" with a three-part progress bar.
 *
 * Layer:   component
 * Uses:    theme
 * Used by: SignUpScreen, ContactScreen, InterestsScreen
 * Why:     sign-up is split into short steps so it feels light. Showing where the person is, in words and in
 *          the bar (never colour alone), tells them how much is left.
 */
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space, type } from "@/theme";

export function StepIndicator({ current, total = 3 }: { current: number; total?: number }) {
  return (
    <View style={styles.wrapper} accessibilityLabel={`Step ${current} of ${total}`}>
      <Text style={styles.text}>
        Step {current} of {total}
      </Text>
      <View style={styles.bar}>
        {Array.from({ length: total }, (_, index) => (
          <View key={index} style={[styles.segment, index < current && styles.done]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[2] },
  text: { ...type.overline, color: colors.textMuted, textTransform: "uppercase" },
  bar: { flexDirection: "row", gap: space[1] },
  segment: { flex: 1, height: 6, borderRadius: radius.full, backgroundColor: colors.border },
  done: { backgroundColor: colors.primary },
});
