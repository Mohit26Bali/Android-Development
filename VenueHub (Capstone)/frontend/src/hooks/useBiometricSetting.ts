/**
 * useBiometricSetting.ts: the Account screen's "Sign in with fingerprint" switch.
 *
 * Layer:   hook
 * Uses:    services/biometricService, services/authService (to check the password)
 * Used by: AccountScreen
 * Why:     turning it ON asks for the password (checked with the server, so a typo is never saved), then for the
 *          fingerprint (so a person cannot lock themselves into a switch that never works), then saves the login in the
 *          phone's secure storage. Turning it OFF deletes it. If the phone has nothing set up, `available` is false and
 *          the screen hides the switch.
 */
import { useEffect, useState } from "react";

import { errorMessage } from "../services/ApiError";
import { login } from "../services/authService";
import { askBiometric, biometricAvailable, biometricEnabled, clearSavedLogin, saveLoginForBiometric } from "../services/biometricService";

export function useBiometricSetting(email: string | null) {
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [asking, setAsking] = useState(false); // the password sheet is open
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void biometricAvailable().then(setAvailable);
    void biometricEnabled().then(setEnabled);
  }, []);

  async function change(on: boolean) {
    setError(null);
    if (on) return setAsking(true);
    await clearSavedLogin();
    setEnabled(false);
  }

  async function confirm(password: string) {
    if (!email || password.length === 0) return setError("Type your password.");
    setSaving(true);
    setError(null);
    try {
      await login({ email, password });
      if (!(await askBiometric("Confirm it is you to turn this on"))) return setError("The fingerprint was not confirmed.");
      await saveLoginForBiometric({ email, password });
      setEnabled(true);
      setAsking(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return { available, enabled, asking, error, saving, change, confirm, close: () => setAsking(false) };
}
