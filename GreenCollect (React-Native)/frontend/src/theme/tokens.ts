// Colours, type and spacing. The plan behind them is in ../../../Docs/MOBILE-DESIGN.md.
// One forest green for the app itself. The bright colours are the materials, and those come from the server.
export interface Colors {
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  action: string; // buttons and whatever is chosen
  plate: string; // the weighing scale
  onPlate: string;
  onPlateMuted: string;
  ageing: string; // waiting to be sent, or late
  alert: string; // errors
}

export const light: Colors = {
  background: "#F0FDF4",
  surface: "#FFFFFF",
  text: "#052E16",
  muted: "#4B5563",
  border: "#C5DBCC",
  action: "#166534",
  plate: "#14532D",
  onPlate: "#FFFFFF",
  onPlateMuted: "#BFE3CC",
  ageing: "#92400E",
  alert: "#C81E1E",
};

export const dark: Colors = {
  background: "#07170D",
  surface: "#10291A",
  text: "#ECFDF3",
  muted: "#A9C4B3",
  border: "#2E523C",
  action: "#DCFCE7",
  plate: "#1D4A2E",
  onPlate: "#FFFFFF",
  onPlateMuted: "#BFE3CC",
  ageing: "#EDB155",
  alert: "#FF9489",
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, screen: 20 } as const;
export const radius = { layer: 5, control: 8, card: 12 } as const;
export const TOUCH = 48;

export const font = { regular: "Archivo_400Regular", semibold: "Archivo_600SemiBold", heavy: "Archivo_800ExtraBold" } as const;

export const type = {
  hero: { fontFamily: font.heavy, fontSize: 72, lineHeight: 78, letterSpacing: -2 },
  number: { fontFamily: font.heavy, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  title: { fontFamily: font.heavy, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  heading: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 23 },
  strong: { fontFamily: font.semibold, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
} as const;
