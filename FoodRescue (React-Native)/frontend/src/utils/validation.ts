// Simple form checks, run before sending a request.
// The backend checks everything again, so these are only for fast, friendly messages.

// Looks like name@domain.tld (not a full email standard, just a sensible check).
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

// Whole number of 1 or more, without a leading zero: "5" and "120" pass; "0", "-3", "2.5" and "abc" fail.
export const isPositiveWholeNumber = (value: string) => /^[1-9]\d*$/.test(value.trim());

// Login form check. Returns one message per bad field; an empty object means "fine".
export function validateLogin(email: string, password: string): { email?: string; password?: string } {
  const errors: { email?: string; password?: string } = {};
  if (!email.trim()) errors.email = "Enter your email address";
  else if (!isEmail(email)) errors.email = "Enter a valid email address";
  if (!password) errors.password = "Enter your password";
  return errors;
}
