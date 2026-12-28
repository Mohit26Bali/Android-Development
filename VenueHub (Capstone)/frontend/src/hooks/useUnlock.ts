/**
 * useUnlock.ts: asks the phone to confirm the owner, and unlocks the app when it says yes.
 *
 * Layer:   hook
 * Uses:    services/biometricService, store (unlock)
 * Used by: LockScreen
 * Why:     the prompt opens by itself when the lock screen appears, and again on request after a cancel. `failed` lets the
 *          screen say "That did not work".
 */
import { useCallback, useEffect, useState } from "react";

import { askBiometric } from "../services/biometricService";
import { useAuth } from "../store";

export function useUnlock() {
  const { unlock } = useAuth();
  const [failed, setFailed] = useState(false);

  const ask = useCallback(async () => {
    setFailed(false);
    if (await askBiometric("Unlock VenueHub")) unlock();
    else setFailed(true);
  }, [unlock]);

  useEffect(() => {
    void ask();
  }, [ask]);

  return { failed, ask };
}
