// Small vibrations for meaningful moments only (a choice, a success, a refusal). Never for plain navigation taps.
import * as Haptics from "expo-haptics";

function safe(run: () => Promise<void>) {
  try {
    run().catch(() => undefined);
  } catch {
    // a phone without a vibration motor: nothing to do
  }
}

export const haptics = {
  selection: () => safe(() => Haptics.selectionAsync()),
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
