/**
 * validators.ts: checks for form fields, as plain functions.
 *
 * Layer:   util (pure functions: no React, no network, so each one is easy to test)
 * Used by: useLogin.ts, and later the sign-up hooks
 * Why:     the app checks fields BEFORE sending, so people see a problem straight away. The backend
 *          checks everything again and is the one that really enforces the rules. The sentences here
 *          match the backend's, so a message looks the same whichever side finds the problem.
 */

/** Errors keyed by field name, e.g. { email: "Enter a valid email address" }. A missing key means no error. */
export type FieldErrors<K extends string> = Partial<Record<K, string>>;

// Deliberately simple: something@something.something with no spaces. The backend does the strict check.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(text: string): boolean {
  return EMAIL_PATTERN.test(text.trim());
}

export interface LoginValues {
  email: string;
  password: string;
}

/** Checks the sign-in form. An empty result means it can be sent. */
export function validateLogin(values: LoginValues): FieldErrors<keyof LoginValues> {
  const errors: FieldErrors<keyof LoginValues> = {};
  if (!values.email.trim()) errors.email = "Email is required";
  else if (!isEmail(values.email)) errors.email = "Enter a valid email address";
  if (!values.password) errors.password = "Password is required";
  return errors;
}

/**
 * Picks the login fields out of the backend's field errors, e.g. { password: "Incorrect password. Please try again." }.
 * Anything the form does not show is ignored; the hook then falls back to the general message.
 */
export function loginFieldErrors(fieldErrors: Record<string, string>): FieldErrors<keyof LoginValues> {
  const errors: FieldErrors<keyof LoginValues> = {};
  if (fieldErrors.email) errors.email = fieldErrors.email;
  if (fieldErrors.password) errors.password = fieldErrors.password;
  return errors;
}
