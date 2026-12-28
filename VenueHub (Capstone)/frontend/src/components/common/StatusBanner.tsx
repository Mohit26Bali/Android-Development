/**
 * StatusBanner.tsx: a coloured message strip with an optional action.
 *
 * Layer:   component
 * Uses:    theme, Icon
 * Used by: LoginScreen (server unreachable, sign-in problems), and later any screen that needs to say something
 * Why:     one look for notices. The design system says status always carries a word or icon, never colour
 *          alone, so every banner has an icon and a sentence. The optional action ("Try again") sits inline.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, pressedOpacity, radius, space, type } from "@/theme";
import { Icon } from "./Icon";
import { IconName } from "./iconData";

type Tone = "danger" | "info" | "success";

interface StatusBannerProps {
  tone: Tone;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

const TONES: Record<Tone, { background: string; foreground: string; icon: IconName }> = {
  danger: { background: colors.dangerTint, foreground: colors.danger, icon: "triangle-alert" },
  info: { background: colors.infoTint, foreground: colors.info, icon: "bell" },
  success: { background: colors.successTint, foreground: colors.success, icon: "check" },
};

export function StatusBanner({ tone, message, actionLabel, onAction }: StatusBannerProps) {
  const { background, foreground, icon } = TONES[tone];
  return (
    <View style={[styles.banner, { backgroundColor: background }]} accessibilityRole="alert">
      <Icon name={icon} size={20} color={foreground} />
      <View style={styles.body}>
        <Text style={[styles.message, { color: foreground }]}>{message}</Text>
        {actionLabel && onAction ? (
          <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8} style={({ pressed }) => pressed && { opacity: pressedOpacity }}>
            <Text style={[styles.action, { color: foreground }]}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: "row", gap: space[3], padding: space[3], borderRadius: radius.md },
  body: { flex: 1, gap: space[2] },
  message: { ...type.bodySmall },
  action: { ...type.label, textDecorationLine: "underline" },
});
