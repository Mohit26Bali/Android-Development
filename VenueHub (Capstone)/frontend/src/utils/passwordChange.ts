/**
 * passwordChange.ts: the checks for the Change password form.
 *
 * Layer:   util (pure functions: no React, no network, so each one is easy to test)
 * Uses:    utils/password (the rules, the same as sign-up and the backend), utils/validators (the FieldErrors shape)
 * Used by: useChangePassword
 * Why:     the new password must meet the same rules as at sign-up, differ from the old one, and be typed twice the same.
 *          The server checks the current password (only it can) and every rule again.
 */
import { passwordProblem } from "./password";
import { FieldErrors, pickFields } from "./validators";

export interface PasswordChangeValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export function validatePasswordChange(values: PasswordChangeValues): FieldErrors<keyof PasswordChangeValues> {
  const errors: FieldErrors<keyof PasswordChangeValues> = {};
  if (!values.currentPassword) errors.currentPassword = "Enter your current password";
  if (!values.newPassword) errors.newPassword = "Enter a new password";
  else {
    const problem = passwordProblem(values.newPassword);
    if (problem) errors.newPassword = problem;
    else if (values.newPassword === values.currentPassword) errors.newPassword = "Choose a password different from the current one";
  }
  if (!errors.newPassword && values.confirmPassword !== values.newPassword) errors.confirmPassword = "The two passwords are not the same";
  return errors;
}

export const passwordChangeFieldErrors = (fieldErrors: Record<string, string>) => pickFields(fieldErrors, ["currentPassword", "newPassword"] as const);
