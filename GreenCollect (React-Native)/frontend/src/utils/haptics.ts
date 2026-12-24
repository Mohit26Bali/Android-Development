import * as Haptics from "expo-haptics";

// Vibration is used for two things only: choosing an option, and hearing back from the server.
const quiet = (p: Promise<void>) => void p.catch(() => {}); // some devices have no vibration motor

export const haptic = {
  choose: () => quiet(Haptics.selectionAsync()),
  success: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  problem: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
