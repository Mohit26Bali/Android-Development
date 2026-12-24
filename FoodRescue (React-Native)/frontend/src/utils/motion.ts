// Motion settings in one place: durations, press scale and which list rows animate.
export const motion = {
  press: 100,
  base: 180,
  entry: 240,
  max: 300,
  pressScale: 0.97,
  staggerStep: 60,
  staggerMax: 6,
} as const;

export const LIST_CHANGE_ANIMATION = true;

export const shouldAnimateEntry = (index: number): boolean => index >= 0 && index < motion.staggerMax;

export const entryDelay = (index: number): number => (shouldAnimateEntry(index) ? index * motion.staggerStep : 0);

// A list that was showing items and now has more or fewer: animate the insert or removal.
export function shouldAnimateListChange(previous: unknown, next: unknown): boolean {
  return Array.isArray(previous) && Array.isArray(next) && previous.length > 0 && previous.length !== next.length;
}
