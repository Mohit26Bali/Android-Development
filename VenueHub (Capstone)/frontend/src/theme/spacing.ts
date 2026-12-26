/**
 * spacing.ts: spacing steps and corner radii.
 *
 * Layer:   theme (pure values)
 * Used by: components and screens, for padding, margins, gaps and rounded corners
 * Why:     the design system uses a 4-point scale with only seven steps. Using these names
 *          instead of loose numbers keeps every screen on the same grid.
 *          Inside a group use 2 or 3 (8 or 12), between groups use 5 (24).
 */
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48 } as const;

// Slots and badges 6, controls 10, cards and sheets 16. `full` is for pills and avatars only.
export const radius = { sm: 6, md: 10, lg: 16, full: 999 } as const;

// The smallest comfortable touch target (the design system's "Touch: 48 minimum height").
export const TOUCH_MIN = 48;
