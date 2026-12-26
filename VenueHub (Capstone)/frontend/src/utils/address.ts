/**
 * address.ts: the rules for the address parts, as plain functions.
 *
 * Layer:   util (pure functions: no React, no network)
 * Used by: validators.ts (the contact check)
 * Why:     the address is asked in three parts (house number and street, city, PIN code) so each can be
 *          checked. These are the SAME rules as the backend (AddressRules.java and UpdateContactRequest), with
 *          the same sentences. They stop the laziest junk ("aaaaaaaa", "12345678", a bare word, a PIN that is
 *          not six digits) but cannot prove an address exists, which only a paid map service could.
 */

/** A message for the house number and street, or null when it looks like an address. */
export function addressLineProblem(line: string): string | null {
  const text = line.trim();
  if (!text) return "Enter your house number and street";
  if (text.length < 5 || text.length > 150) return "House number and street must be between 5 and 150 characters";
  const looksReal =
    /\p{L}/u.test(text) && // at least one letter
    new Set(text.replace(/\s/g, "")).size >= 3 && // not "aaaaaaaa" or "abababab"
    (/\d/.test(text) || text.split(/[\s,]+/).filter(Boolean).length >= 2); // a number, or at least two words
  return looksReal ? null : "Enter your house number and street, for example 12 Lake View Road";
}

/** A message for the city, or null. Letters, spaces, dots, apostrophes and dashes only. */
export function cityProblem(city: string): string | null {
  const text = city.trim();
  if (!text) return "Enter your city";
  if (text.length < 2 || text.length > 60) return "City must be between 2 and 60 characters";
  return /^\p{L}[\p{L} .'-]*$/u.test(text) ? null : "City can only have letters, spaces, dots and dashes";
}

/** A message for the PIN code, or null. Six digits, never starting with 0. */
export function pinCodeProblem(pin: string): string | null {
  if (!pin.trim()) return "Enter your PIN code";
  return /^[1-9][0-9]{5}$/.test(pin.trim()) ? null : "Enter a valid 6-digit PIN code";
}
