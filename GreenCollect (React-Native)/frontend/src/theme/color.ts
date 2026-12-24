const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** share 0 = all of `from`, 1 = all of `to`. */
export function blend(from: string, to: string, share: number): string {
  const b = parts(to);
  return `#${parts(from).map((v, i) => Math.round(v + (b[i]! - v) * share).toString(16).padStart(2, "0")).join("")}`;
}

function luminance(hex: string) {
  const [r, g, b] = parts(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Black or white, whichever reads better on this material's colour. */
export const inkOn = (hex: string) => (1.05 / (luminance(hex) + 0.05) > (luminance(hex) + 0.05) / 0.058 ? "#FFFFFF" : "#14181F");

/** The second stripe of an estimate: away from the text colour, so the text stays readable on both. */
export const stripeOf = (hex: string) => blend(hex, inkOn(hex) === "#FFFFFF" ? "#000000" : "#FFFFFF", 0.26);
