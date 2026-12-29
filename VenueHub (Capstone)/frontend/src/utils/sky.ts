/**
 * sky.ts: the colours of the sky on the sign-in screen for an hour of the day.
 *
 * Layer:   util (pure function: no React)
 * Used by: SkyStage (the sign-in header), LoginScreen (the greeting)
 * Why:     the header is a little sky that follows the real clock: sunrise, a bright day, a warm dusk, a navy night with stars. It is
 *          decoration only; the text on it switches between navy and ivory (`dark`) so it stays readable in every light.
 */
export interface Sky {
  top: string;
  bottom: string;
  /** True when the sky is dark, so text on it must be light. */
  dark: boolean;
  /** What hangs in the sky. */
  body: "sun" | "moon";
  stars: boolean;
  greeting: "Good morning" | "Good afternoon" | "Good evening" | "Welcome back";
}

export function skyFor(hour: number): Sky {
  if (hour >= 5 && hour < 8) return { top: "#F7D9B5", bottom: "#8FD0D6", dark: false, body: "sun", stars: false, greeting: "Good morning" };
  if (hour >= 8 && hour < 12) return { top: "#BDEBE4", bottom: "#E8F6F3", dark: false, body: "sun", stars: false, greeting: "Good morning" };
  if (hour >= 12 && hour < 17) return { top: "#A9E3E0", bottom: "#E8F6F3", dark: false, body: "sun", stars: false, greeting: "Good afternoon" };
  if (hour >= 17 && hour < 20) return { top: "#F2A56E", bottom: "#2F5878", dark: true, body: "sun", stars: false, greeting: "Good evening" };
  // after 20:00 it is still evening; in the small hours "Good evening" would be silly, so it just welcomes you back
  return { top: "#0F2233", bottom: "#17525A", dark: true, body: "moon", stars: true, greeting: hour >= 20 ? "Good evening" : "Welcome back" };
}
