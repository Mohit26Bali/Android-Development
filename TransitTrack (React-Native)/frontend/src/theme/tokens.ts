// Colours, type and spacing. The plan behind them is in ../../../MOBILE-DESIGN.md.
export interface Colors {
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  action: string;
  onAction: string;
  live: string; // only for live data
  ageing: string; // only for data that is getting old
  alert: string; // only for disruptions and errors
  onRoute: string; // text and icons on a route colour or on the certainty panel
  onRouteMuted: string;
}

export const light: Colors = {
  background: "#F8FAFC",
  surface: "#FFFFFF",
  text: "#172554",
  muted: "#475569",
  border: "#CBD5E1",
  action: "#1D4ED8",
  onAction: "#FFFFFF",
  live: "#0F766E",
  ageing: "#B45309",
  alert: "#C81E1E",
  onRoute: "#FFFFFF",
  onRouteMuted: "#DBE4F3",
};

export const dark: Colors = {
  background: "#0A1020",
  surface: "#172138",
  text: "#EEF3FC",
  muted: "#A6B3CB",
  border: "#33415F",
  action: "#93B4FF",
  onAction: "#0A1020",
  live: "#2DD4BF",
  ageing: "#F5B544",
  alert: "#FF9489",
  onRoute: "#FFFFFF",
  onRouteMuted: "#DBE4F3",
};

/** The app's own blue, where a route's colour would otherwise be: the welcome screen and the account. */
export const BRAND = "#1D4ED8";
/** A route whose colour is not known. */
export const NO_ROUTE = "#475569";

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, screen: 20 } as const;
export const radius = { control: 8, card: 16 } as const;
export const TOUCH = 48;

export const font = {
  regular: "AnekLatin_400Regular",
  semibold: "AnekLatin_600SemiBold",
  bold: "AnekLatin_700Bold",
} as const;

export const type = {
  hero: { fontFamily: font.bold, fontSize: 96, lineHeight: 100 },
  number: { fontFamily: font.bold, fontSize: 40, lineHeight: 44 },
  title: { fontFamily: font.bold, fontSize: 24, lineHeight: 30 },
  heading: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 23 },
  strong: { fontFamily: font.semibold, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
} as const;
