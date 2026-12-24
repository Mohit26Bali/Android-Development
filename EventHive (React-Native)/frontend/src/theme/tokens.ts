// Colours, type and spacing. The plan behind them is in ../../../Docs/MOBILE-DESIGN.md.
// Coral means one thing: this is yours.
export interface Colors {
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  action: string; // buttons and whatever is chosen
  onAction: string;
  soft: string; // a quiet violet field
  panel: string; // the midnight block with the seats
  onPanel: string;
  onPanelMuted: string;
  taken: string; // a seat somebody has
  takenOnPanel: string;
  free: string; // the outline of a free seat
  freeOnPanel: string;
  yours: string; // your own seat, and nothing else
  onYours: string;
  ageing: string; // waiting, changed, offline
  alert: string; // called off, errors
}

export const light: Colors = {
  background: "#FAF9FF",
  surface: "#FFFFFF",
  text: "#211B35",
  muted: "#676179",
  border: "#D5CEE8",
  action: "#6240F0",
  onAction: "#FFFFFF",
  soft: "#F1EDFF",
  panel: "#211B4A",
  onPanel: "#FFFFFF",
  onPanelMuted: "#C8C0EA",
  taken: "#6D4AFF",
  takenOnPanel: "#9A84FF",
  free: "#B9AEDD",
  freeOnPanel: "#6A60A3",
  yours: "#FF8066",
  onYours: "#211B35",
  ageing: "#A34A00",
  alert: "#C81E1E",
};

export const dark: Colors = {
  background: "#120E26",
  surface: "#1E183D",
  text: "#F3F0FF",
  muted: "#B5ADD1",
  border: "#443B70",
  action: "#AC9AFF",
  onAction: "#120E26",
  soft: "#2A2254",
  panel: "#2A2160",
  onPanel: "#FFFFFF",
  onPanelMuted: "#C8C0EA",
  taken: "#9A84FF",
  takenOnPanel: "#9A84FF",
  free: "#6A60A3",
  freeOnPanel: "#7A70B5",
  yours: "#FF8066",
  onYours: "#211B35",
  ageing: "#F5B26B",
  alert: "#FF9C92",
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, screen: 20 } as const;
export const radius = { control: 12, card: 16, panel: 24 } as const;
export const TOUCH = 48;

export const font = { regular: "FamiljenGrotesk_400Regular", semibold: "FamiljenGrotesk_600SemiBold", bold: "FamiljenGrotesk_700Bold" } as const;

export const type = {
  number: { fontFamily: font.bold, fontSize: 36, lineHeight: 41, letterSpacing: -0.6 },
  day: { fontFamily: font.bold, fontSize: 30, lineHeight: 33, letterSpacing: -0.5 },
  title: { fontFamily: font.bold, fontSize: 24, lineHeight: 29, letterSpacing: -0.3 },
  heading: { fontFamily: font.bold, fontSize: 19, lineHeight: 24 },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 25 },
  strong: { fontFamily: font.semibold, fontSize: 17, lineHeight: 23 },
  small: { fontFamily: font.regular, fontSize: 15, lineHeight: 21 },
  label: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20 },
} as const;
