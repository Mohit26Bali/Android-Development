import type { Pickup, Unit } from "../models/pickup";

/** 9.7, 12, 0.25: never more digits than there are */
export const num = (n: number) => String(Math.round(n * 100) / 100);
export const kg = (n: number) => `${num(n)} kg`;
export const estimate = (n: number, unit: Unit) => (unit === "KG" ? `about ${kg(n)}` : n === 1 ? "1 bag" : `${num(n)} bags`);

/** Weighed kilos if there are any; otherwise it always reads as an estimate. */
export function amountOf(p: Pickup) {
  if (p.totalKg !== null) return kg(p.totalKg);
  return p.status === "COLLECTED" ? "not weighed" : estimate(p.estimatedQuantity, p.quantityUnit);
}

export const dateOfPickup = (p: Pickup) => p.scheduledDate ?? p.preferredDate;
export const materialNames = (p: Pickup) => p.items.map((i) => i.name).join(", ");
