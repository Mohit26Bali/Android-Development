/**
 * haptics.ts: short vibrations that go with a tap, a choice, a success or a failure.
 *
 * Layer:   component support
 * Uses:    expo-haptics
 * Used by: PressScale (buttons, cards), the chips and calendar days, CelebrationModal, LoginScreen (a failed sign-in)
 * Why:     feel is half of "wow". One place decides what each moment feels like: a light tick for a tap, a lighter
 *          "selection" click for choosing, and the phone's own success / warning / error patterns. A phone without a
 *          vibration motor, or with touch vibration turned off, simply ignores these calls, and a failure here must never
 *          break a tap, so every call swallows its errors.
 */
import * as Haptics from "expo-haptics";

export type HapticKind = "light" | "select" | "success" | "warning" | "error";

export function haptic(kind: HapticKind): void {
  const run = {
    light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
    select: () => Haptics.selectionAsync(),
    success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    warning: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
    error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
  }[kind];
  void Promise.resolve(run()).catch(() => undefined);
}
