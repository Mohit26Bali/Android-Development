// Everything the login screen needs besides drawing: the typed values, the checks,
// the call to the backend and the error messages.
import { useRef, useState } from "react";

import { DEMO_PASSWORD, DemoAccount } from "../components/auth/demoAccounts";
import { useAuth } from "../context/AuthContext";
import { describeAuthError } from "../utils/authErrors";
import { haptics } from "../utils/haptics";
import { validateLogin } from "../utils/validation";

export function useLoginForm() {
  const { signIn, notice } = useAuth();
  const [email, setEmailValue] = useState("");
  const [password, setPasswordValue] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false); // blocks a second tap before the screen has re-drawn

  // Typing in a field clears its old error, so people are not told off for what they already fixed.
  const setEmail = (value: string) => {
    setEmailValue(value);
    setErrors((e) => ({ ...e, email: undefined }));
    setFormError(null);
  };
  const setPassword = (value: string) => {
    setPasswordValue(value);
    setErrors((e) => ({ ...e, password: undefined }));
    setFormError(null);
  };

  async function logIn(emailValue: string, passwordValue: string) {
    if (busy.current) return;
    const found = validateLogin(emailValue, passwordValue);
    if (found.email || found.password) {
      setErrors(found);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      await signIn({ email: emailValue, password: passwordValue });
      // On success the app switches to the main screens by itself.
    } catch (error) {
      haptics.error();
      const described = describeAuthError(error);
      setFormError(described.formError);
      setErrors({ email: described.fieldErrors.email, password: described.fieldErrors.password });
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return {
    email,
    password,
    errors,
    formError,
    notice, // e.g. "Your login has expired. Please log in again."
    submitting,
    setEmail,
    setPassword,
    submit: () => logIn(email, password),
    // Demo button: fill the fields and log in straight away
    loginAs: (account: DemoAccount) => {
      setEmailValue(account.email);
      setPasswordValue(DEMO_PASSWORD);
      return logIn(account.email, DEMO_PASSWORD);
    },
  };
}
