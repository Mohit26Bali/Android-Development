import type { Confidence } from "../models/live";

/** No certainty left. Darker than the navy of the brand, so it cannot be taken for route N1. */
export const INK = "#141D33";

const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** share 0 = all of `from`, 1 = all of `to`. */
export function blend(from: string, to: string, share: number): string {
  const b = parts(to);
  return `#${parts(from).map((v, i) => Math.round(v + (b[i]! - v) * share).toString(16).padStart(2, "0")).join("")}`;
}

/** Colour means certainty: a live bus shows the route's full colour, and it drains away as we know less. */
const CERTAINTY: Record<Confidence, number> = { LIVE: 1, AGEING: 0.6, ESTIMATED: 0.28, SCHEDULED: 0 };

export function certaintyColor(routeColor: string, confidence: Confidence): string {
  return blend(INK, routeColor, CERTAINTY[confidence]);
}

/** A route colour as a thin line. Lighter on a dark background, so it stays visible. */
export function lineColor(routeColor: string, dark: boolean): string {
  return dark ? blend(routeColor, "#FFFFFF", 0.4) : routeColor;
}
