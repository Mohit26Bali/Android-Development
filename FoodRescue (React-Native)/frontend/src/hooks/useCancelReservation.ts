// "Cancel reservation" for one card: ask first (it cannot be undone), then call the backend.
// Success or failure, the list is reloaded afterwards so it shows the true state.
import { useRef, useState } from "react";
import { Alert } from "react-native";

import { toastStore } from "../context/toastStore";
import { errorMessage } from "../services/ApiError";
import { cancelReservation } from "../services/reservationService";
import { haptics } from "../utils/haptics";

export function useCancelReservation(reservationId: number, onChanged: () => void) {
  const [cancelling, setCancelling] = useState(false);
  const busy = useRef(false);

  async function run() {
    if (busy.current) return;
    busy.current = true;
    setCancelling(true);
    try {
      await cancelReservation(reservationId);
      haptics.success();
      toastStore.show("Reservation cancelled. The food is available to other organisations again.");
    } catch (e) {
      haptics.error();
      toastStore.show(errorMessage(e), "error", 4500);
    } finally {
      busy.current = false;
      setCancelling(false);
      onChanged();
    }
  }

  const confirm = () =>
    Alert.alert("Cancel this reservation?", "Another organisation will be able to reserve this food instead.", [
      { text: "Keep it", style: "cancel" },
      { text: "Cancel reservation", style: "destructive", onPress: () => void run() },
    ]);

  return { cancelling, confirm };
}
