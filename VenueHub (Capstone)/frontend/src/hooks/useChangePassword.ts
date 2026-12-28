/**
 * useChangePassword.ts: the Change password form.
 *
 * Layer:   hook
 * Uses:    services/profileService (changePassword), services/ApiError, utils/validators (the rules, the same as sign-up)
 * Used by: screens/ChangePasswordScreen
 * Why:     three boxes: the current password, the new one (checked live by the strength list, and by the same rules as at
 *          sign-up) and the new one again. A wrong current password comes back from the server as a problem with that box,
 *          and does NOT sign the person out (api.ts knows the difference). On success the boxes are emptied and `changed`
 *          is true, so the screen can say so; typing again clears that message.
 */
import { useRef, useState } from "react";

import { ApiError, errorMessage } from "../services/ApiError";
import { changePassword } from "../services/profileService";
import { PasswordChangeValues, passwordChangeFieldErrors, validatePasswordChange } from "../utils/passwordChange";
import { FieldErrors } from "../utils/validators";

const EMPTY: PasswordChangeValues = { currentPassword: "", newPassword: "", confirmPassword: "" };

export function useChangePassword() {
  const [values, setValues] = useState<PasswordChangeValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<keyof PasswordChangeValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  function setField(key: keyof PasswordChangeValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError(null);
    setChanged(false);
  }

  async function submit() {
    if (busy.current) return;
    const found = validatePasswordChange(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      await changePassword(values.currentPassword, values.newPassword);
      setValues(EMPTY);
      setChanged(true);
    } catch (e) {
      const fields = e instanceof ApiError ? passwordChangeFieldErrors(e.fieldErrors) : {};
      if (Object.keys(fields).length > 0) setErrors(fields);
      else setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, changed, submitting, setField, submit };
}
