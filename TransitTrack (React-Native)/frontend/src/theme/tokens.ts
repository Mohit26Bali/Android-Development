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
  background: "#F5F6F1",
  surface: "#FFFFFF",
  text: "#15211C",
  muted: "#52605A",
  border: "#D5DAD3",
  action: "#2356C4",
  onAction: "#FFFFFF",
  live: "#0B7A4B",
  ageing: "#8F5A00",
  alert: "#B8371B",
  onRoute: "#FFFFFF",
  onRouteMuted: "#DDE5E0",
};

export const dark: Colors = {
  background: "#101814",
  surface: "#1A2520",
  text: "#EEF2EC",
  muted: "#A3B0A9",
  border: "#33413A",
  action: "#8FB1FF",
  onAction: "#101814",
  live: "#4CC98C",
  ageing: "#E5AE4A",
  alert: "#FF8F73",
  onRoute: "#FFFFFF",
  onRouteMuted: "#DDE5E0",
};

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
