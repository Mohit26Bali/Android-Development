// The numbers of a count-up: from where it was to where it must end, eased so it slows near the end.
// No React code here, so it can be tested.

export const COUNT_UP_MS = 1000;

/** Ease-out: fast at first, gentle at the end. progress and the result are between 0 and 1. */
export function easeOutCubic(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return 1 - Math.pow(1 - p, 3);
}

/** The whole number to show at a moment of the count. At progress 1 it is exactly `to`. */
export function countUpValue(from: number, to: number, progress: number): number {
  if (progress >= 1) return to;
  return Math.round(from + (to - from) * easeOutCubic(progress));
}

/** "3 donations rescued": the number and its word, singular when it is exactly 1. */
export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}
