/**
 * useSignUp.ts: sign-up step 1 (the account), everything except drawing it.
 *
 * Layer:   hook
 * Uses:    utils/validators (check fields first), services/authService (register), services/ApiError,
 *          store (sign in with the answer)
 * Used by: screens/SignUpScreen
 * Why:     the screen only draws. This hook holds the three fields, the error messages and the sending state.
 *
 * Flow: check the fields here (the password with the same rules as the backend), then register. The answer
 * carries a token, so the person is signed in at once. Because sign-up is not finished, navigation then moves
 * them on to step 2 by itself. A problem the backend reports for one field (for example "An account with this
 * email already exists") is shown under that field.
 */
import { useRef, useState } from "react";

import { register } from "../services/authService";
import { ApiError, errorMessage } from "../services/ApiError";
import { useAuth } from "../store";
import { FieldErrors, SignUpValues, signUpFieldErrors, validateSignUp } from "../utils/validators";

const EMPTY: SignUpValues = { name: "", email: "", password: "" };

export function useSignUp() {
  const { signIn } = useAuth();
  const [values, setValues] = useState<SignUpValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<keyof SignUpValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false); // stops a second tap from sending twice

  /** Changes one field and clears that field's old error. */
  function setField(key: keyof SignUpValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError(null);
  }

  async function submit() {
    if (busy.current) return;
    const found = validateSignUp(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      await signIn(await register(values));
    } catch (e) {
      const fields = e instanceof ApiError ? signUpFieldErrors(e.fieldErrors) : {};
      if (Object.keys(fields).length > 0) setErrors(fields);
      else setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, submitting, setField, submit };
}
