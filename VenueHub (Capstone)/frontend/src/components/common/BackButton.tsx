/**
 * BackButton.tsx: the back arrow at the top of a screen that was opened from a list.
 *
 * Layer:   component
 * Uses:    Icon, theme
 * Used by: FacilityDetailScreen, and later the booking screens
 * Why:     48 x 48 for a thumb, with a spoken label. The arrow is the design system's chevron turned around.
 */
import { Pressable, StyleSheet, View } from "react-native";

import { colors, pressedOpacity, TOUCH_MIN } from "@/theme";
import { Icon } from "./Icon";

export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onPress} style={({ pressed }) => [styles.button, pressed && { opacity: pressedOpacity }]} hitSlop={8}>
      <View style={styles.turned}>
        <Icon name="chevron-right" size={28} color={colors.text} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: "center", justifyContent: "center", marginLeft: -12 },
  turned: { transform: [{ rotate: "180deg" }] },
});
