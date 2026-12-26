/**
 * phone.ts: Indian mobile number rules, as plain functions.
 *
 * Layer:   util (pure functions)
 * Used by: validators.ts (the contact check)
 * Why:     same rule as the backend (PhoneNumbers.java): 10 digits starting with 6, 7, 8 or 9. People may type
 *          spaces, dashes, +91 or a leading 0. The backend stores 10 digits and shows "+91 98765 43210".
 */


/** The 10 digits, or null when the text is not a valid mobile number. */
export function normalizePhone(text: string): string | null {
  let digits = text.trim().replace(/[\s\-().]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export const PHONE_PROBLEM = "Enter a valid 10-digit mobile number, for example 98765 43210";

/** A message for the form, or null when the number is fine. */
export function phoneProblem(text: string): string | null {
  if (!text.trim()) return "Enter your phone number";
  return normalizePhone(text) === null ? PHONE_PROBLEM : null;
}

/** "+91 98765 43210" (or any accepted form) -> "98765 43210", for a box that already shows "+91" in front. */
export function phoneForInput(shown: string): string {
  const digits = normalizePhone(shown);
  return digits ? `${digits.slice(0, 5)} ${digits.slice(5)}` : shown;
}

/** "9876543210" -> "+91 98765 43210". Anything else is shown as it is. */
export function formatPhone(stored: string): string {
  return /^\d{10}$/.test(stored) ? `+91 ${stored.slice(0, 5)} ${stored.slice(5)}` : stored;
}
