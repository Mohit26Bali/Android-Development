/**
 * feedback.ts: what a press looks like.
 *
 * Layer:   theme
 * Imports: colors
 * Used by: every tappable component (chips, slot chips, steppers, option cards, links, back button)
 * Why:     the design system asks for feedback on press and selection within 150 ms. On iOS a pressed chip takes the
 *          light petrol tint; on Android it also shows the system ripple, in the same petrol at low strength. One definition
 *          here, so every tappable thing reacts the same way, and nothing hard-codes a colour for it.
 */
import { colors } from "./colors";

/** Android ripple for tappable things on a light surface (petrol at 15%). Pass as `android_ripple`. */
export const ripple = { color: "rgba(11, 85, 99, 0.15)" } as const;

/** The background of a pressed chip or card that is not selected. */
export const pressedBackground = colors.primaryTint;

/** How much a pressed text link, icon button or banner action fades. */
export const pressedOpacity = 0.55;

/**
 * How a screen makes room for the keyboard. Android in this SDK draws edge to edge, so the system no longer shrinks the
 * window for the keyboard; the same "padding" behaviour is then the right one on both platforms. Every screen that has
 * text boxes uses this one constant, so it can be changed in one place if a device test shows a problem.
 */
export const KEYBOARD_BEHAVIOR = "padding" as const;
