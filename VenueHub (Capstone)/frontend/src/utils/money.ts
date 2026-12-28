/**
 * money.ts: money as words ("₹1,500"), from whole paise.
 *
 * Layer:   util (pure functions)
 * Used by: FacilityCard, FacilityDetailScreen, BookingSheet, the reservation cards, BookingSection
 * Why:     the server stores and sends money as whole PAISE (a whole number), never decimals, so nothing can be
 *          rounded wrongly. Only this file turns paise into what people read. Indian grouping is used (1,50,000), and
 *          paise are shown only when there are some.
 */

/** "₹300", "₹1,500", "₹1,50,000", "₹99.50". */
export function formatRupees(paise: number): string {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  const digits = String(rupees);
  const last3 = digits.slice(-3);
  const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  const grouped = head ? `${head},${last3}` : last3;
  return `₹${grouped}${rest ? `.${String(rest).padStart(2, "0")}` : ""}`;
}

/**
 * Rupees as typed ("300", "99.5", "1,500") into whole paise, or null if it is not a sensible price. Done with whole
 * numbers on purpose (no floating point), so 99.10 is exactly 9910 paise.
 */
export function rupeesToPaise(text: string): number | null {
  const clean = text.trim().replace(/,/g, "");
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0") || "0");
}

/** Whole paise as the text for a price box: 30000 is "300", 9950 is "99.50". */
export function paiseToRupeesText(paise: number): string {
  const rest = paise % 100;
  return `${Math.floor(paise / 100)}${rest ? `.${String(rest).padStart(2, "0")}` : ""}`;
}

/** "₹300 per hour", or "Free". */
export function describePrice(pricePerHourPaise: number): string {
  return pricePerHourPaise === 0 ? "Free" : `${formatRupees(pricePerHourPaise)} per hour`;
}

/** "10 minutes", "1 minute", "45 seconds": how long a held booking waits for payment. */
export function describeHold(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) return seconds === 60 ? "1 minute" : `${seconds / 60} minutes`;
  return `${seconds} seconds`;
}
