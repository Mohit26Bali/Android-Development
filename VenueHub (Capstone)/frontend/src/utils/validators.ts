/**
 * validators.ts: checks for form fields, as plain functions.
 *
 * Layer:   util (pure functions: no React, no network, so each one is easy to test)
 * Uses:    password.ts, phone.ts and address.ts (the rules for those fields)
 * Used by: useLogin, useSignUp, useContactStep, useBookingForm, useBlockForm, useEditProfile (nameProblem)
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

/** The problem with a person's name, in the backend's words, or undefined. Used at sign-up and when editing the profile. */
export function nameProblem(text: string): string | undefined {
  const name = text.trim();
  if (!name) return "Name is required";
  if (name.length < 2 || name.length > 100) return "Name must be between 2 and 100 characters";
  return undefined;
}

export function validateSignUp(values: SignUpValues): FieldErrors<keyof SignUpValues> {
  const errors: FieldErrors<keyof SignUpValues> = {};
  const name = nameProblem(values.name);
  if (name) errors.name = name;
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

// --- Booking: the confirm sheet ---------------------------------------------------------------
export interface BookingValues {
  attendees: number;
  /** How many back-to-back hours. */
  hours: number;
  /** What it is for, or null. */
  purposeId: number | null;
  note: string;
}

export const NOTE_MAX = 200;

/** Checks how many people are coming (never above the capacity), how many hours (never above what fits) and the note. */
export function validateBooking(values: BookingValues, capacity: number, maxHours: number, purposeRequired: boolean): FieldErrors<keyof BookingValues> {
  const errors: FieldErrors<keyof BookingValues> = {};
  if (purposeRequired && values.purposeId === null) errors.purposeId = "Choose what it is for";
  if (!Number.isInteger(values.hours) || values.hours < 1) errors.hours = "At least 1 hour";
  else if (values.hours > maxHours) errors.hours = maxHours === 1 ? "This time can only be booked for one hour" : `At most ${maxHours} hours from this time`;
  if (!Number.isInteger(values.attendees) || values.attendees < 1) errors.attendees = "At least 1 person";
  else if (values.attendees > capacity) errors.attendees = `This facility holds at most ${capacity} people`;
  if (values.note.length > NOTE_MAX) errors.note = "Note is too long";
  return errors;
}

export const bookingFieldErrors = (fieldErrors: Record<string, string>) => pickFields(fieldErrors, ["attendees", "hours", "purposeId", "note"] as const);

export const REASON_MAX = 200;

/** A block needs a reason (the backend requires one too), kept short. Returns the problem, or undefined. */
export function blockReasonProblem(reason: string): string | undefined {
  if (reason.trim().length === 0) return "Give a reason";
  if (reason.length > REASON_MAX) return "Reason is too long";
  return undefined;
}
