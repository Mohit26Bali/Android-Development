// Razorpay wants an Indian mobile number as 10 digits starting with 6-9.
// The profile may hold "+91 98765 43210", "09876543210" and so on.
// Returns the 10 digits, or null if it is not a valid mobile number.
export function toIndianMobile(raw: string | null | undefined): string | null {
  if (!raw) return null;

  let digits = raw.replace(/\D/g, "");

  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}
