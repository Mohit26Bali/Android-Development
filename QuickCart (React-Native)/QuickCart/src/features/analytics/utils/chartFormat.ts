// Turns numbers into the text shown on charts. No React in here, just
// numbers in and text out, so each function is easy to check on its own.

// Indian digit grouping: 489008 -> "4,89,008" (last 3 digits, then pairs)
function groupIndian(whole: string): string {
  if (whole.length <= 3) return whole;
  const lastThree = whole.slice(-3);
  const rest = whole.slice(0, -3);
  return rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree;
}

// The full amount, rounded to whole rupees: 489008 -> "₹4,89,008"
// Used for totals and for the text shown when a slice or bar is tapped.
export function formatRupees(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  const text = "₹" + groupIndian(String(rounded));
  return amount < 0 && rounded !== 0 ? "-" + text : text;
}

// A short amount that fits above a bar or on an axis:
//   950 -> "₹950", 12500 -> "₹12.5K", 489008 -> "₹4.9L", 25000000 -> "₹2.5Cr"
// (K = thousand, L = lakh = 1,00,000, Cr = crore = 1,00,00,000)
export function formatShortRupees(amount: number): string {
  const value = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  if (value >= 10000000) return `${sign}₹${trim(value / 10000000)}Cr`;
  if (value >= 100000) return `${sign}₹${trim(value / 100000)}L`;
  if (value >= 1000) return `${sign}₹${trim(value / 1000)}K`;
  return `${sign}₹${Math.round(value)}`;
}

// 1 decimal, but no ".0": 4.0 -> "4", 4.94 -> "4.9"
function trim(value: number): string {
  return String(Math.round(value * 10) / 10);
}

// A count with the right word: 1 -> "1 order", 27 -> "27 orders"
export function formatOrders(count: number): string {
  return `${count} ${count === 1 ? "order" : "orders"}`;
}

// A percent for a pie slice: 90.1 -> "90.1%", 4 -> "4%"
export function formatPercent(percent: number): string {
  return `${trim(percent)}%`;
}

// A short label for the bottom of a chart. Keeps only the first word of
// the month label when there is little room: "Dec 2026" -> "Dec"
export function shortMonth(label: string): string {
  return label.split(" ")[0];
}
