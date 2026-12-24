// "Withdraw donation": ask first (it cannot be undone), then take it back.
import { useRef, useState } from "react";
import { Alert } from "react-native";

import { toastStore } from "../context/toastStore";
import { errorMessage } from "../services/ApiError";
import { withdrawDonation } from "../services/donationService";
import { haptics } from "../utils/haptics";

export function useWithdrawDonation(donationId: number, onFinished: () => void) {
  const [withdrawing, setWithdrawing] = useState(false);
  const busy = useRef(false);

  async function run() {
    if (busy.current) return;
    busy.current = true;
    setWithdrawing(true);
    try {
      await withdrawDonation(donationId);
      haptics.success();
      toastStore.show("Donation withdrawn. Organisations can no longer see it.");
    } catch (e) {
      haptics.error();
      toastStore.show(errorMessage(e), "error", 4500);
    } finally {
      busy.current = false;
      setWithdrawing(false);
      onFinished(); // success or refusal, the screen then shows the true state
    }
  }

  const confirm = () =>
    Alert.alert("Withdraw this donation?", "Organisations will no longer see it. This cannot be undone.", [
      { text: "Keep it", style: "cancel" },
      { text: "Withdraw", style: "destructive", onPress: () => void run() },
    ]);

  return { withdrawing, confirm };
}
