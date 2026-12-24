// The sign-up form: typed values, checks, the call to the backend and the error messages.
import { useRef, useState } from "react";

import { useAuth } from "../context/AuthContext";
import { ApiError, errorMessage } from "../services/ApiError";
import { EMPTY_SIGN_UP, mapSignUpFieldErrors, SignUpErrors, SignUpField, SignUpValues, toRegisterInput, validateSignUp } from "../utils/signUpForm";

export function useSignUpForm() {
  const { signUp } = useAuth();
  const [values, setValues] = useState<SignUpValues>(EMPTY_SIGN_UP);
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  // Change one value and clear that field's old error
  function setField<K extends keyof SignUpValues>(key: K, value: SignUpValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key as SignUpField]: undefined }));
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
      await signUp(toRegisterInput(values));
      // On success the app switches to the main screens by itself.
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length > 0) setErrors(mapSignUpFieldErrors(e.fieldErrors));
      else if (e instanceof ApiError && e.status === 409) setErrors({ email: e.message }); // "Email is already registered"
      else setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, submitting, setField, submit };
}
