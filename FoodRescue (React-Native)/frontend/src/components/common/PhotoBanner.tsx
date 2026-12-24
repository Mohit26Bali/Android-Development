// A wide photo that fades in. It shows the donor's own photo of the food. When there is none it shows a calm
// placeholder, never a stock picture, so what you see is always the real food.
// Decorative: screen readers skip it (the text around it says everything).
import { Image, ImageStyle } from "expo-image";
import { StyleProp, StyleSheet, Text, View } from "react-native";

import { useReducedMotion } from "../../hooks/useReducedMotion";
import { spacing, theme, typography } from "../../theme";
import { motion } from "../../utils/motion";
import { photoUri } from "../../utils/photos";
import { Icon } from "./Icon";

interface PhotoBannerProps {
  photoUrl: string | null;
  height: number;
  style?: StyleProp<ImageStyle>;
}

export function PhotoBanner({ photoUrl, height, style }: PhotoBannerProps) {
  const reduced = useReducedMotion();
  const uri = photoUri(photoUrl);

  if (!uri) {
    return (
      <View style={[styles.placeholder, { height }]} accessible={false}>
        <Icon name="donations" size={Math.min(56, height / 3)} muted />
        <Text style={styles.text}>No photo added</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={[{ width: "100%", height, backgroundColor: theme.colors.primarySoft }, style]}
      contentFit="cover"
      transition={reduced ? 0 : motion.entry}
      recyclingKey={uri}
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: { width: "100%", alignItems: "center", justifyContent: "center", gap: spacing.xs, backgroundColor: theme.colors.primarySoft },
  text: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary },
});
