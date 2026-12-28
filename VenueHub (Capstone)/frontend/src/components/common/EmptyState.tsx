/**
 * EmptyState.tsx: the screen for "nothing here" and "could not load", with one picture, one sentence, one action.
 *
 * Layer:   component
 * Uses:    Illustration, Button, theme
 * Used by: FacilitiesScreen, FacilityDetailScreen, AccountScreen, and later My bookings, notifications and the admin lists
 * Why:     the design system's rule for empty states: one illustration, one sentence, one action. An empty list
 *          and a failed load look alike to a person ("nothing to see"), so both use this, with a different
 *          message, and a failed load always offers "Try again".
 */
import { Image, StyleSheet, Text, View } from "react-native";

import { colors, radius, space, type } from "@/theme";
import { ART, ArtName, isArt } from "./art";
import { Button } from "./Button";
import { Illustration } from "./Illustration";
import { IllustrationName } from "./illustrationData";

interface EmptyStateProps {
  /** A full-colour picture (art.ts) or one of the older plan drawings. */
  illustration: ArtName | IllustrationName;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ illustration, title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.wrapper}>
      {isArt(illustration) ? (
        <Image source={ART[illustration]} style={styles.art} resizeMode="contain" accessibilityRole="image" accessibilityLabel="" />
      ) : (
        <View style={styles.picture}>
          <Illustration name={illustration} />
        </View>
      )}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} variant="secondary" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[3], paddingVertical: space[5] },
  art: { width: "100%", height: 170 }, // contained, never cropped
  picture: { height: 150, borderRadius: radius.lg, overflow: "hidden" },
  title: { ...type.heading, color: colors.text },
  message: { ...type.body, color: colors.textMuted },
});
