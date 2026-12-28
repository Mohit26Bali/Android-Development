/**
 * theme/index.ts: the single door into the theme.
 *
 * Layer:   theme
 * Used by: components and screens, which write `import { colors, space, type } from "@/theme"`
 * Why:     one import path, so nobody reaches into individual theme files.
 */
export { colors } from "./colors";
export { KEYBOARD_BEHAVIOR, pressedBackground, pressedOpacity, ripple } from "./feedback";
export type { ColorName } from "./colors";
export { space, radius, TOUCH_MIN } from "./spacing";
export { type } from "./typography";
