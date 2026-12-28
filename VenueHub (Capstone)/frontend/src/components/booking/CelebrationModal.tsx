/**
 * CelebrationModal.tsx: a full-screen "it worked" moment: a picture that pops in, a headline, one button.
 *
 * Layer:   component
 * Uses:    Modal, Pop, FadeInUp, Button, art, theme
 * Used by: BookingSection (after a booking is made)
 * Why:     a small green notice is easy to miss and does not feel like an achievement. This is the reward for finishing
 *          the main journey. It also says what happens next (pay, or see it) and has one clear button. Tapping outside or
 *          Back closes it.
 */
import { useEffect } from "react";
import { Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { ART, ArtName } from "@/components/common/art";
import { Button } from "@/components/common/Button";
import { haptic } from "@/components/motion/haptics";
import { FadeInUp } from "@/components/motion/FadeInUp";
import { Pop } from "@/components/motion/Pop";
import { colors, radius, space, type } from "@/theme";

interface Props {
  visible: boolean;
  art: ArtName;
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
  onClose: () => void;
}

export function CelebrationModal({ visible, art, title, message, actionLabel, onAction, onClose }: Props) {
  useEffect(() => {
    if (visible) haptic("success");
  }, [visible]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
        <Pressable style={styles.card} onPress={() => undefined}>
          <Pop>
            <Image source={ART[art]} style={styles.art} resizeMode="contain" accessibilityLabel="" />
          </Pop>
          <FadeInUp delay={250} style={styles.text}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
          </FadeInUp>
          <FadeInUp delay={400} style={styles.buttons}>
            <Button label={actionLabel} onPress={onAction} />
            <Button label="Close" variant="secondary" onPress={onClose} />
          </FadeInUp>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(20, 43, 59, 0.6)", justifyContent: "center", padding: space[5] },
  card: { backgroundColor: colors.background, borderRadius: radius.lg, padding: space[5], gap: space[4] },
  art: { width: "100%", height: 170 },
  text: { gap: space[2] },
  title: { ...type.display, color: colors.text, textAlign: "center" },
  message: { ...type.body, color: colors.textMuted, textAlign: "center" },
  buttons: { gap: space[2] },
});
