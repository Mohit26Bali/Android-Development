/**
 * useServerStatus.ts: is the backend reachable right now?
 *
 * Layer:   hook
 * Uses:    services/healthService
 * Used by: screens/LoginScreen, which shows a banner when the answer is "offline"
 * Why:     the commonest demo-day problem is "the phone cannot reach the server". Checking when the screen
 *          opens tells the person immediately, with a Try again button, instead of failing after they type.
 */
import { useCallback, useEffect, useState } from "react";

import { checkHealth } from "../services/healthService";

export type ServerStatus = "checking" | "online" | "offline";

export function useServerStatus() {
  const [status, setStatus] = useState<ServerStatus>("checking");

  const check = useCallback(async () => {
    setStatus("checking");
    try {
      await checkHealth();
      setStatus("online");
    } catch {
      setStatus("offline");
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  return { status, check };
}
