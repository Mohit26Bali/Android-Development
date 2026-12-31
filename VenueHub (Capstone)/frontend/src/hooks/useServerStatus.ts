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

import { ApiError } from "../services/ApiError";
import { getApiUrl } from "../services/config";
import { checkHealth } from "../services/healthService";

export type ServerStatus = "checking" | "online" | "offline";

export function useServerStatus() {
  const [status, setStatus] = useState<ServerStatus>("checking");
  const [reason, setReason] = useState("");

  const check = useCallback(async () => {
    setStatus("checking");
    try {
      await checkHealth();
      setStatus("online");
    } catch (e) {
      setReason(e instanceof ApiError ? (e.detail || `HTTP ${e.status}`) : String(e));
      setStatus("offline");
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  /** `address` and `reason` are for developers: the screen shows them on development builds only. */
  return { status, check, address: getApiUrl(), reason };
}
