/**
 * useLogin.ts: everything the sign-in screen needs except drawing it.
 *
 * Layer:   hook (screen logic: state, checks, calling services)
 * Uses:    utils/validators (check fields before sending), services/authService (the call),
 *          services/ApiError (read the backend's answer), store (sign in on success), services/config (demo switch)
 * Used by: screens/LoginScreen
 * Why:     the screen only draws; this hook holds the form values, the error messages and the "sending" state.
 *          That keeps the screen short and lets the logic change without touching the layout.
 *
 * Flow: check the fields locally, then call the backend. A wrong email or password comes back as a field
 * error from the backend and is shown under that field; any other problem becomes one general message.
 */
import { useRef, useState } from "react";

import { login } from "../services/authService";
import { ApiError, errorMessage } from "../services/ApiError";
import { SHOW_DEMO_LOGINS } from "../services/config";
import { useAuth } from "../store";
import { FieldErrors, LoginValues, loginFieldErrors, validateLogin } from "../utils/validators";

const EMPTY: LoginValues = { email: "", password: "" };

export function useLogin() {
  const { signIn } = useAuth();
  const [values, setValues] = useState<LoginValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<keyof LoginValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false); // the doorway swings open before the app appears
  const busy = useRef(false); // stops a second tap from sending twice before `submitting` shows

  /** Changes one field and clears that field's old error. */
  function setField(key: keyof LoginValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError(null);
  }

  /** Fills both fields at once (the demo quick-fill buttons). */
  function fill(email: string, password: string) {
    setValues({ email, password });
    setErrors({});
    setFormError(null);
  }

  async function submit() {
    if (busy.current) return;
    const found = validateLogin(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const answer = await login(values);
      setSucceeded(true);
      await new Promise((resolve) => setTimeout(resolve, 650)); // a beat for the doorway to open
      await signIn(answer);
    } catch (e) {
      const fields = e instanceof ApiError ? loginFieldErrors(e.fieldErrors) : {};
      if (Object.keys(fields).length > 0) setErrors(fields);
      else setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, submitting, succeeded, setField, fill, submit, demoLogins: SHOW_DEMO_LOGINS };
}
