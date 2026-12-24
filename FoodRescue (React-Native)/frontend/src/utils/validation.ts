// PHASE 2: simple form checks, run before sending a request.
// The backend checks everything again, so these are only for fast, friendly messages.

// Looks like name@domain.tld (not a full email standard, just a sensible check).
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

// Whole number of 1 or more, without a leading zero: "5" and "120" pass; "0", "-3", "2.5" and "abc" fail.
export const isPositiveWholeNumber = (value: string) => /^[1-9]\d*$/.test(value.trim());
