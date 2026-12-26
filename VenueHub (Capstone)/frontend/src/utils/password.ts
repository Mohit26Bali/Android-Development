/**
 * password.ts: the password rules, as plain functions.
 *
 * Layer:   util (pure functions: no React, no network)
 * Used by: validators.ts (the sign-up check), PasswordStrength.tsx (the bar and the checklist)
 * Why:     these are the SAME rules the backend enforces (PasswordPolicy.java), with the same sentences, so
 *          the form can show a problem while the person types. The backend still checks everything again,
 *          because a client can skip the app's checks.
 */


// Passwords people choose far too often. Compared on letters only, so "Password@123" and "P@ssw0rd!" both match.
const COMMON_WORDS = [
  "password", "passw", "qwerty", "qwertyuiop", "asdfgh", "asdfghjkl", "zxcvbn", "welcome", "letmein", "iloveyou",
  "admin", "administrator", "login", "master", "monkey", "dragon", "football", "baseball", "cricket", "sunshine",
  "princess", "shadow", "superman", "batman", "secret", "changeme", "hello", "freedom", "whatever", "abcdef",
  "abcdefgh", "india", "venuehub", "test", "user", "guest", "root",
];

const SWAPS: Record<string, string> = { "@": "a", "4": "a", "3": "e", "1": "i", "!": "i", "0": "o", $: "s", "5": "s", "7": "t" };

const lettersOnly = (text: string) => text.replace(/[^a-z]/g, "");
const undoSwaps = (text: string) => text.replace(/[@43 1!0$57]/g, (c) => SWAPS[c] ?? c);

function matchesCommon(core: string): boolean {
  return COMMON_WORDS.some((word) => core === word || (core.startsWith(word) && core.length - word.length <= 2));
}

/** Common when its letters, with or without the look-alike swaps (@ for a, 0 for o...), are a common word (plus at most two letters). */
export function isCommonPassword(password: string): boolean {
  const lower = password.toLowerCase();
  return matchesCommon(lettersOnly(lower)) || matchesCommon(lettersOnly(undoSwaps(lower)));
}

export interface PasswordCheck {
  id: "length" | "lower" | "upper" | "digit" | "special" | "common";
  label: string;
  met: boolean;
}

/** The rules as a checklist, for the sign-up form. */
export function passwordChecks(password: string): PasswordCheck[] {
  const hasLength = password.length >= 8 && password.length <= 72;
  return [
    { id: "length", label: "8 to 72 characters, no spaces", met: hasLength && !/\s/.test(password) },
    { id: "lower", label: "A lowercase letter", met: /[a-z]/.test(password) },
    { id: "upper", label: "An uppercase letter", met: /[A-Z]/.test(password) },
    { id: "digit", label: "A number", met: /[0-9]/.test(password) },
    { id: "special", label: "A special character, such as ! @ # $ %", met: /[^\sA-Za-z0-9]/.test(password) },
    { id: "common", label: "Not a common password", met: password.length > 0 && !isCommonPassword(password) },
  ];
}

/** The first rule the password breaks, in the backend's words, or null when it is fine. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8 || password.length > 72) return "Password must be 8 to 72 characters";
  if (/\s/.test(password)) return "Password cannot contain spaces";
  if (!/[a-z]/.test(password)) return "Add a lowercase letter";
  if (!/[A-Z]/.test(password)) return "Add an uppercase letter";
  if (!/[0-9]/.test(password)) return "Add a number";
  if (!/[^A-Za-z0-9]/.test(password)) return "Add a special character such as ! @ # $ %";
  if (isCommonPassword(password)) return "That password is too common. Choose something harder to guess.";
  return null;
}

export type StrengthLabel = "Weak" | "Fair" | "Good" | "Strong";

export interface PasswordStrength {
  label: StrengthLabel;
  level: 1 | 2 | 3 | 4; // how many of the four bar segments are filled
  accepted: boolean; // every rule is met, so the backend will take it
}

/** Weak or Fair while a rule is unmet; Good when all are met; Strong when it is also 12 characters or more. Empty -> null. */
export function passwordStrength(password: string): PasswordStrength | null {
  if (!password) return null;
  const met = passwordChecks(password).filter((c) => c.met).length;
  if (passwordProblem(password) !== null) return met >= 4 ? { label: "Fair", level: 2, accepted: false } : { label: "Weak", level: 1, accepted: false };
  return password.length >= 12 ? { label: "Strong", level: 4, accepted: true } : { label: "Good", level: 3, accepted: true };
}
