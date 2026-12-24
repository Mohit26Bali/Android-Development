import type { Pickup } from "../../models/pickup";
import { num } from "../../utils/amount";

export interface BaleLayer {
  code: string;
  name: string;
  color: string;
  amount: number;
  /** Shown on the right of the layer; empty when nobody gave an amount for this material. */
  value: string;
}

export const MIN_LAYER = 34;
export const GAP = 2; // keeps two layers apart without relying on their colours

/** The layers of one pickup: weights if it was weighed, otherwise the estimates. */
export function layersOf(p: Pickup): BaleLayer[] {
  const weighed = p.totalKg !== null;
  return p.items
    .filter((i) => !weighed || (i.weighedKg ?? 0) > 0) // promised but not handed over: not in the bale
    .map((i) => {
      const amount = weighed ? i.weighedKg! : i.quantity;
      return { code: i.code, name: i.name, color: i.color, amount: amount ?? p.estimatedQuantity / p.items.length, value: amount === null ? "" : num(amount) };
    });
}

/** Every layer is tall enough to read; the rest of the height is shared out by amount. */
export function heightsOf(layers: BaleLayer[], height: number, min: number): number[] {
  const total = layers.reduce((n, l) => n + l.amount, 0) || 1;
  const spare = Math.max(0, height - layers.length * min - (layers.length - 1) * GAP);
  return layers.map((l) => min + (spare * l.amount) / total);
}
