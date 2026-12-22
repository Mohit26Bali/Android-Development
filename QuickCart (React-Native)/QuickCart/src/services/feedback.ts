import { Vibration } from "react-native";

// A very short buzz when something is added or done, so the tap feels real.
export function tapFeedback(): void {
  Vibration.vibrate(12);
}
