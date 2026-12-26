/**
 * validators.ts: checks for form fields, as plain functions.
 *
 * Layer:   util (pure functions: no React, no network, so each one is easy to test)
 * Uses:    password.ts, phone.ts and address.ts (the rules for those fields)
 * Used by: useLogin, useSignUp, useContactStep
 * Why:     the app checks fields BEFORE sending, so people see a problem straight away. The backend checks
 *          everything again and is the one that really enforces the rules. The sentences here match the
 *          backend's, so a message looks the same whichever side finds the problem.
 */
import { addressLineProblem, cityProblem, pinCodeProblem } from "./address";
import { passwordProblem } from "./password";
import { phoneProblem } from "./phone";

/** Errors keyed by field name, e.g. { email: "Enter a valid email address" }. A missing key means no error. */
export type FieldErrors<K extends string> = Partial<Record<K, string>>;

// Deliberately simple: something@something.something with no spaces. The backend does the strict check.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(text: string): boolean {
  return EMAIL_PATTERN.test(text.trim());
}

// A required email field, used by sign-in and sign-up.
function emailProblem(email: string): string | null {
  if (!email.trim()) return "Email is required";
  return isEmail(email) ? null : "Enter a valid email address";
}

/** Keeps only the wanted fields from the backend's field errors; anything else is ignored. */
export function pickFields<K extends string>(fieldErrors: Record<string, string>, keys: readonly K[]): FieldErrors<K> {
  const picked: FieldErrors<K> = {};
  for (const key of keys) if (fieldErrors[key]) picked[key] = fieldErrors[key];
  return picked;
}

// --- Sign in -------------------------------------------------------------------------
export interface LoginValues {
  email: string;
  password: string;
}

export function validateLogin(values: LoginValues): FieldErrors<keyof LoginValues> {
  const errors: FieldErrors<keyof LoginValues> = {};
  const email = emailProblem(values.email);
  if (email) errors.email = email;
  if (!values.password) errors.password = "Password is required";
  return errors;
}

export const loginFieldErrors = (fieldErrors: Record<string, string>) => pickFields(fieldErrors, ["email", "password"] as const);

// --- Sign-up step 1: the account ---------------------------------------------------------
export interface SignUpValues {
  name: string;
  email: string;
  password: string;
}

export function validateSignUp(values: SignUpValues): FieldErrors<keyof SignUpValues> {
  const errors: FieldErrors<keyof SignUpValues> = {};
  const name = values.name.trim();
  if (!name) errors.name = "Name is required";
  else if (name.length < 2 || name.length > 100) errors.name = "Name must be between 2 and 100 characters";
  const email = emailProblem(values.email);
  if (email) errors.email = email;
  if (!values.password) errors.password = "Password is required";
  else {
    const problem = passwordProblem(values.password);
    if (problem) errors.password = problem;
  }
  return errors;
}

export const signUpFieldErrors = (fieldErrors: Record<string, string>) => pickFields(fieldErrors, ["name", "email", "password"] as const);

// --- Sign-up step 2: contact details -------------------------------------------------------
export interface ContactValues {
  phone: string;
  addressLine: string;
  city: string;
  pinCode: string;
}

export function validateContact(values: ContactValues): FieldErrors<keyof ContactValues> {
  const errors: FieldErrors<keyof ContactValues> = {};
  const phone = phoneProblem(values.phone);
  if (phone) errors.phone = phone;
  const addressLine = addressLineProblem(values.addressLine);
  if (addressLine) errors.addressLine = addressLine;
  const city = cityProblem(values.city);
  if (city) errors.city = city;
  const pinCode = pinCodeProblem(values.pinCode);
  if (pinCode) errors.pinCode = pinCode;
  return errors;
}

export const contactFieldErrors = (fieldErrors: Record<string, string>) => pickFields(fieldErrors, ["phone", "addressLine", "city", "pinCode"] as const);
