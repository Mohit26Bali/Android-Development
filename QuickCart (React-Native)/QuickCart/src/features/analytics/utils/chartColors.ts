// The colours used by every analytics chart, in one place.
// To change how the charts look, change them here.

// The QuickCart teal, the same one the buttons and headers use
export const PRIMARY = "#00796b";
export const PRIMARY_DARK = "#00695c";
export const PRIMARY_LIGHT = "#e0f2f1";

// A second colour, used when two charts sit on the same screen
// (for example the admin's order-count bars next to the revenue bars)
export const ACCENT = "#f57c00";

// Chart text and lines
export const TEXT = "#333333";
export const TEXT_MUTED = "#777777";
export const GRID_LINE = "#eeeeee";

// Colours for pie slices, picked so neighbours are easy to tell apart.
// The first one is the QuickCart teal.
const SLICE_COLORS = [
  "#00796b", // teal
  "#f57c00", // orange
  "#2563eb", // blue
  "#c2185b", // pink
  "#7b1fa2", // purple
  "#689f38", // green
  "#fbc02d", // yellow
  "#0097a7", // cyan
  "#d32f2f", // red
  "#5d4037", // brown
];

// Grey for slices that are not a real group
const UNKNOWN_COLOR = "#9e9e9e";

// Names the backend uses for "no real category". They always get grey,
// so they never look like a normal category.
const UNKNOWN_NAMES = ["Deleted product", "Uncategorized"];

// The colour of the slice at this position (0 = the first, biggest slice).
// With more than 10 slices the colours simply start again.
export function sliceColor(index: number): string {
  return SLICE_COLORS[index % SLICE_COLORS.length];
}

// Same as sliceColor, but "Deleted product" and "Uncategorized" are grey.
// Grey slices do not use up a colour, so the real categories keep the
// first colours in order.
export function categoryColors(names: string[]): string[] {
  let next = 0;
  return names.map((name) =>
    UNKNOWN_NAMES.includes(name) ? UNKNOWN_COLOR : sliceColor(next++),
  );
}
