/**
 * useServerAddress.ts: the "Server address" setting: check an address, save it, or go back to automatic.
 *
 * Layer:   hook
 * Uses:    services/serverAddress, services/config, utils/apiUrl
 * Used by: screens/LoginScreen (through ServerAddressSheet)
 * Why:     when the phone cannot find the backend on its own, typing the PC's address once fixes it for good. The address
 *          is tidied (http:// and :8090 added if missing), tested against the health endpoint, and only then saved.
 */
import { useCallback, useState } from "react";

import { getApiUrl, getApiUrlSource } from "../services/config";
import { clearServerAddress, probeServer, saveServerAddress } from "../services/serverAddress";
import { normalizeServerAddress } from "../utils/apiUrl";

export function useServerAddress(onChanged: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /** Returns true when the address answered and was saved. */
  const save = useCallback(async (text: string): Promise<boolean> => {
    const address = normalizeServerAddress(text);
    if (!address) {
      setError("That does not look like an address. Try 192.168.1.20 or http://192.168.1.20:8090");
      return false;
    }
    setBusy(true);
    setError("");
    const problem = await probeServer(address);
    if (problem) {
      setError(`${problem} Nothing was saved. Is the backend running, and is the phone on the same Wi-Fi?`);
      setBusy(false);
      return false;
    }
    await saveServerAddress(address);
    setBusy(false);
    onChanged();
    return true;
  }, [onChanged]);

  const useAutomatic = useCallback(async () => {
    await clearServerAddress();
    setError("");
    onChanged();
  }, [onChanged]);

  return { save, useAutomatic, busy, error, clearError: () => setError(""), current: getApiUrl(), automatic: getApiUrlSource() !== "saved" };
}
