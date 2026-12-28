/**
 * useBiometricLogin.ts: "Sign in with fingerprint" on the sign-in screen.
 *
 * Layer:   hook
 * Uses:    services/biometricService (the phone's prompt, the saved login), services/authService, store (signIn)
 * Used by: LoginScreen
 * Why:     offered only when the person turned it on in Account and the phone still has a fingerprint or lock. The phone
 *          confirms the owner, then the saved email and password sign in the normal way. If the server refuses them
 *          (the password was changed elsewhere) the saved login is deleted and the person is told to sign in once with the
 *          new password, then turn it on again.
 */
import { useEffect, useState } from "react";

import { ApiError, errorMessage } from "../services/ApiError";
import { login } from "../services/authService";
import { askBiometric, biometricAvailable, clearSavedLogin, loadSavedLogin } from "../services/biometricService";
import { useAuth } from "../store";

export function useBiometricLogin() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState<string | null>(null); // set only when fingerprint sign-in can be offered
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([loadSavedLogin(), biometricAvailable()]).then(([saved, available]) => {
      if (active) setEmail(saved && available ? saved.email : null);
    });
    return () => {
      active = false;
    };
  }, []);

  async function signInWithFingerprint() {
    if (busy) return;
    setMessage(null);
    if (!(await askBiometric("Sign in to VenueHub"))) return;
    const saved = await loadSavedLogin();
    if (!saved) return setEmail(null);
    setBusy(true);
    try {
      await signIn(await login(saved));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        await clearSavedLogin();
        setEmail(null);
        setMessage("Your password has changed. Sign in with it once, then turn fingerprint sign-in on again in Account.");
      } else {
        setMessage(errorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  }

  return { email, busy, message, signInWithFingerprint };
}
