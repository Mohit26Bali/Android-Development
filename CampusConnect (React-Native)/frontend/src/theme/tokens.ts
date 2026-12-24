// Colours, type and spacing. The plan behind them is in ../../../Docs/MOBILE-DESIGN.md.
// There is one strong colour, yellow, and it means one thing: this could be yours.
export interface Colors {
  background: string; // the board
  hole: string; // the holes in the board
  surface: string;
  text: string;
  muted: string;
  border: string;
  action: string;
  match: string;
  onMatch: string;
  onPhoto: string;
  ageing: string; // waiting, or offline
  alert: string; // errors
}

export const light: Colors = {
  background: "#F8FAFC",
  hole: "#CBD5E1",
  surface: "#FFFFFF",
  text: "#172554",
  muted: "#475569",
  border: "#CBD5E1",
  action: "#172554",
  match: "#FFC61A",
  onMatch: "#172554",
  onPhoto: "#FFFFFF",
  ageing: "#B45309",
  alert: "#DC2626",
};

export const dark: Colors = {
  background: "#0B1533",
  hole: "#24315C",
  surface: "#172554",
  text: "#F1F5F9",
  muted: "#B4C0D6",
  border: "#3A4A7D",
  action: "#F1F5F9",
  match: "#FFC61A",
  onMatch: "#172554",
  onPhoto: "#FFFFFF",
  ageing: "#F0B866",
  alert: "#FF9A8C",
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, screen: 20 } as const;
export const radius = { control: 6, card: 8 } as const;
export const TOUCH = 48;

export const font = { regular: "Barlow_400Regular", semibold: "Barlow_600SemiBold", sign: "BarlowCondensed_700Bold" } as const;

export const type = {
  code: { fontFamily: font.sign, fontSize: 56, lineHeight: 62, letterSpacing: 6 },
  number: { fontFamily: font.sign, fontSize: 38, lineHeight: 42 },
  title: { fontFamily: font.sign, fontSize: 25, lineHeight: 29 },
  heading: { fontFamily: font.sign, fontSize: 22, lineHeight: 27 },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 24 },
  strong: { fontFamily: font.semibold, fontSize: 17, lineHeight: 23 },
  small: { fontFamily: font.regular, fontSize: 15, lineHeight: 20 },
  label: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20 },
} as const;
