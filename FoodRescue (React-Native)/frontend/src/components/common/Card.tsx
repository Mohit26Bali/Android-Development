// The white rounded box used for donations, reservations and details.
// Give it an `onPress` and the whole card becomes tappable.
//
//   <Card onPress={() => open(donation.id)}> ...content... </Card>
//   <Card> ...content, not tappable... </Card>
import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { components, elevation, theme } from "../../theme";
import { PressableScale } from "./PressableScale";

interface CardProps {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string; // what a screen reader says for a tappable card
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, onPress, accessibilityLabel, style }: CardProps) {
  if (!onPress) {
    return <View style={[styles.card, style]}>{children}</View>;
  }

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
    >
      {children}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: components.card.radius,
    borderWidth: components.card.borderWidth,
    borderColor: theme.colors.border,
    padding: components.card.padding,
    gap: components.card.gap,
    ...elevation.low,
  },
  pressed: {
    backgroundColor: theme.colors.surfaceSunken, // a light change so a tap feels acknowledged
  },
});
