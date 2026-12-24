/**
 * FoodRescue Design System
 * ---------------------------------------------------------------------------
 * Central source of truth for app colours, typography, spacing, radii,
 * elevations, and reusable component tokens.
 *
 * Stack: React Native + TypeScript
 *
 * Brand idea:
 *   FoodRescue connects food donors with recipient organisations.
 *   Green = trust, sustainability, community.
 *   Orange = action, warmth, food, urgency (use selectively).
 *
 * Usage:
 *   import { lightTheme, darkTheme, spacing, typography } from "../theme/theme";
 *   const theme = lightTheme;
 *
 *   <View style={{ backgroundColor: theme.colors.background }}>
 *     <Text style={{ color: theme.colors.textPrimary }}>FoodRescue</Text>
 *   </View>
 *
 * For a real app, put this file somewhere like:
 *   src/theme/theme.ts
 *
 * Accessibility:
 * - Use textPrimary/textSecondary for text, not decorative brand colours.
 * - Green/orange are brand accents. Do not use orange text on white for
 *   small text because contrast is insufficient.
 * - Do not communicate donation status by colour alone. Always show a label.
 * - Validate contrast again if colours or font weights are changed.
 */

// ---------------------------------------------------------------------------
// 1. BRAND PALETTE
// ---------------------------------------------------------------------------

export const brand = {
  forest: "#0F6B4B",       // Primary brand green
  forestDark: "#084C37",   // Dark brand / high-emphasis surfaces
  forestDeep: "#063B2C",   // Deepest green, dark theme backgrounds
  leaf: "#2F9E68",         // Supporting green
  mint: "#D1FAE5",         // Soft green surface
  mintLight: "#ECFDF5",    // Very light green tint

  orange: "#F97316",       // Brand accent / primary action highlight
  orangeDark: "#C2410C",   // Accessible orange for text on light surfaces
  orangeSoft: "#FFF1E6",    // Soft orange surface

  cream: "#FFF7ED",        // Warm neutral background
  white: "#FFFFFF",
} as const;

// ---------------------------------------------------------------------------
// 2. NEUTRAL PALETTE
// ---------------------------------------------------------------------------

export const neutral = {
  white: "#FFFFFF",
  gray50: "#F8FAF9",
  gray100: "#F1F5F3",
  gray200: "#E3EAE6",
  gray300: "#CBD5CF",
  gray400: "#9AA8A0",
  gray500: "#6B7A72",
  gray600: "#526158",
  gray700: "#39483F",
  gray800: "#25352C",
  gray900: "#17251D",
  black: "#0D1711",
} as const;

// ---------------------------------------------------------------------------
// 3. SEMANTIC / FEEDBACK COLOURS
// ---------------------------------------------------------------------------

export const semantic = {
  success: {
    main: "#15783F",
    dark: "#116338",
    surface: "#EAF7EF",
    border: "#B9E2C8",
    text: "#14532D",
  },
  warning: {
    main: "#A65F00",
    dark: "#854D0E",
    surface: "#FFF6DF",
    border: "#F2D38A",
    text: "#713F12",
  },
  danger: {
    main: "#C62828",
    dark: "#991B1B",
    surface: "#FDECEC",
    border: "#F2B8B8",
    text: "#8B1E1E",
  },
  info: {
    main: "#1769AA",
    dark: "#15558A",
    surface: "#EAF3FC",
    border: "#B8D7F0",
    text: "#174B75",
  },
} as const;

// ---------------------------------------------------------------------------
// 4. DONATION AND RESERVATION STATUS COLOURS
// Always pair these with visible status text.
// ---------------------------------------------------------------------------

export const statusColors = {
  available: {
    background: "#EAF7EF",
    foreground: "#14532D",
    border: "#B9E2C8",
    dot: "#16834A",
  },
  reserved: {
    background: "#FFF1E6",
    foreground: "#9A3412",
    border: "#FDBA74",
    dot: "#EA580C",
  },
  completed: {
    background: "#EAF3FC",
    foreground: "#174B75",
    border: "#B8D7F0",
    dot: "#1769AA",
  },
  expired: {
    background: "#F1F5F3",
    foreground: "#526158",
    border: "#CBD5CF",
    dot: "#6B7A72",
  },
  cancelled: {
    background: "#FDECEC",
    foreground: "#8B1E1E",
    border: "#F2B8B8",
    dot: "#C62828",
  },
} as const;

// ---------------------------------------------------------------------------
// 5. LIGHT THEME
// Default theme. Recommended for the initial FoodRescue MVP.
// ---------------------------------------------------------------------------

export const lightTheme = {
  mode: "light" as const,

  colors: {
    // Brand
    primary: brand.forest,
    primaryHover: brand.forestDark,
    primaryPressed: brand.forestDeep,
    primarySoft: brand.mint,
    primarySubtle: brand.mintLight,
    onPrimary: brand.white,

    secondary: brand.orange,
    secondaryHover: "#EA580C",
    secondaryPressed: "#C2410C",
    secondarySoft: brand.orangeSoft,
    // Dark text, not white: white on the bright orange only reaches a contrast of 2.8 (needs 4.5).
    // Dark text on this orange reaches 5.7. Buttons use green for the main action anyway.
    onSecondary: neutral.gray900,

    // App surfaces
    background: "#F7FAF8",
    backgroundWarm: brand.cream,
    surface: brand.white,
    surfaceRaised: brand.white,
    surfaceSunken: neutral.gray50,
    surfaceBrand: brand.mintLight,
    surfaceAccent: brand.orangeSoft,

    // Text
    textPrimary: "#17251D",
    textSecondary: "#526158",
    textTertiary: "#607068",
    textDisabled: "#9AA8A0",
    textOnBrand: brand.white,
    textLink: brand.forest,

    // Borders and separators
    border: "#E3EAE6",
    borderStrong: "#CBD5CF",
    divider: "#E9EFEB",
    focusRing: "#2F9E68",

    // Icons
    iconPrimary: brand.forest,
    iconSecondary: "#6B7A72",
    iconMuted: "#7C8B82",
    iconOnBrand: brand.white,
    iconAccent: brand.orange,

    // Inputs
    inputBackground: brand.white,
    inputBorder: "#7C8B82",
    inputBorderFocused: brand.forest,
    inputPlaceholder: "#607068",
    inputText: "#17251D",
    inputDisabled: "#F1F5F3",

    // Navigation
    tabBarBackground: brand.white,
    tabBarActive: brand.forest,
    tabBarInactive: "#607068",
    headerBackground: brand.white,

    // Feedback
    success: semantic.success.main,
    successSurface: semantic.success.surface,
    warning: semantic.warning.main,
    warningSurface: semantic.warning.surface,
    danger: semantic.danger.main,
    dangerSurface: semantic.danger.surface,
    info: semantic.info.main,
    infoSurface: semantic.info.surface,

    // Status
    status: statusColors,
  },
} as const;

// ---------------------------------------------------------------------------
// 6. DARK THEME
// Optional. Keep surfaces green-tinted rather than pure black.
// ---------------------------------------------------------------------------

export const darkTheme = {
  mode: "dark" as const,

  colors: {
    // Brand
    primary: "#55C18A",
    primaryHover: "#75D6A5",
    primaryPressed: "#2F9E68",
    primarySoft: "#123D2D",
    primarySubtle: "#102F24",
    onPrimary: "#062719",

    secondary: "#FB923C",
    secondaryHover: "#FDBA74",
    secondaryPressed: "#F97316",
    secondarySoft: "#492713",
    onSecondary: "#271305",

    // App surfaces
    background: "#0D1712",
    backgroundWarm: "#1B1914",
    surface: "#14221A",
    surfaceRaised: "#1A2B21",
    surfaceSunken: "#0A120D",
    surfaceBrand: "#123D2D",
    surfaceAccent: "#492713",

    // Text
    textPrimary: "#F2F7F3",
    textSecondary: "#C0CEC4",
    textTertiary: "#91A397",
    textDisabled: "#64756A",
    textOnBrand: "#062719",
    textLink: "#75D6A5",

    // Borders and separators
    border: "#2A3B30",
    borderStrong: "#405448",
    divider: "#26372C",
    focusRing: "#75D6A5",

    // Icons
    iconPrimary: "#75D6A5",
    iconSecondary: "#A9B8AE",
    iconMuted: "#718078",
    iconOnBrand: "#062719",
    iconAccent: "#FB923C",

    // Inputs
    inputBackground: "#14221A",
    inputBorder: "#6B8073",
    inputBorderFocused: "#75D6A5",
    inputPlaceholder: "#91A397",
    inputText: "#F2F7F3",
    inputDisabled: "#1A2B21",

    // Navigation
    tabBarBackground: "#14221A",
    tabBarActive: "#75D6A5",
    tabBarInactive: "#91A397",
    headerBackground: "#14221A",

    // Feedback
    success: "#55C18A",
    successSurface: "#123D2D",
    warning: "#FBBF24",
    warningSurface: "#3B2C10",
    danger: "#F87171",
    dangerSurface: "#421C1C",
    info: "#60A5FA",
    infoSurface: "#172F49",

    // Status: dark-mode equivalents
    status: {
      available: {
        background: "#123D2D",
        foreground: "#A7F3D0",
        border: "#276749",
        dot: "#55C18A",
      },
      reserved: {
        background: "#492713",
        foreground: "#FDBA74",
        border: "#9A4B1B",
        dot: "#FB923C",
      },
      completed: {
        background: "#172F49",
        foreground: "#BFDBFE",
        border: "#28527A",
        dot: "#60A5FA",
      },
      expired: {
        background: "#26332B",
        foreground: "#C0CEC4",
        border: "#405448",
        dot: "#91A397",
      },
      cancelled: {
        background: "#421C1C",
        foreground: "#FECACA",
        border: "#7F3030",
        dot: "#F87171",
      },
    },
  },
} as const;

// ---------------------------------------------------------------------------
// 7. TYPOGRAPHY
// Use a single family throughout the app. Inter is a good choice if bundled.
// If no custom font is installed, use the platform system font.
// ---------------------------------------------------------------------------

export const typography = {
  fontFamily: {
    regular: "Inter",
    medium: "Inter-Medium",
    semibold: "Inter-SemiBold",
    bold: "Inter-Bold",
    // For Android/iOS fallback, replace with undefined or omit fontFamily.
  },

  fontSize: {
    xs: 11,
    sm: 12,
    md: 14,
    base: 16,
    lg: 18,
    xl: 20,
    "2xl": 24,
    "3xl": 28,
    "4xl": 34,
    display: 40,
  },

  lineHeight: {
    xs: 16,
    sm: 18,
    md: 20,
    base: 24,
    lg: 26,
    xl: 28,
    "2xl": 32,
    "3xl": 36,
    "4xl": 42,
    display: 48,
  },

  fontWeight: {
    regular: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
    extrabold: "800",
  } as const,

  letterSpacing: {
    tight: -0.6,
    normal: 0,
    wide: 0.4,
    label: 0.8,
  },
} as const;

// ---------------------------------------------------------------------------
// 8. SPACING
// Base unit = 4. Prefer these values over arbitrary margins and paddings.
// ---------------------------------------------------------------------------

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
  "3xl": 40,
  "4xl": 48,
  "5xl": 64,
  "6xl": 80,
} as const;

// ---------------------------------------------------------------------------
// 9. BORDER RADIUS
// FoodRescue should feel friendly, but avoid making every surface pill-shaped.
// ---------------------------------------------------------------------------

export const radius = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  pill: 999,
  circular: 999,
} as const;

// ---------------------------------------------------------------------------
// 10. ELEVATION / SHADOW
// React Native shadow props differ between iOS and Android.
// Use elevation for Android and shadow* for iOS.
// ---------------------------------------------------------------------------

export const elevation = {
  none: {
    elevation: 0,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
  },
  low: {
    elevation: 1,
    shadowColor: "#16352B",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  medium: {
    elevation: 3,
    shadowColor: "#16352B",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.10,
    shadowRadius: 8,
  },
  high: {
    elevation: 6,
    shadowColor: "#16352B",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
  },
} as const;

// ---------------------------------------------------------------------------
// 11. COMPONENT TOKENS
// Use these to keep repeated UI elements visually consistent.
// ---------------------------------------------------------------------------

export const components = {
  button: {
    height: {
      sm: 40,
      md: 48,
      lg: 56,
    },
    radius: radius.lg,
    horizontalPadding: spacing.xl,
    iconGap: spacing.sm,
  },

  input: {
    height: 52,
    radius: radius.md,
    horizontalPadding: spacing.base,
    borderWidth: 1,
  },

  card: {
    radius: radius.xl,
    padding: spacing.base,
    gap: spacing.md,
    borderWidth: 1,
  },

  chip: {
    height: 30,
    radius: radius.pill,
    horizontalPadding: spacing.md,
  },

  badge: {
    radius: radius.sm,
    horizontalPadding: spacing.sm,
    verticalPadding: spacing.xs,
  },

  screen: {
    horizontalPadding: spacing.base,
    topPadding: spacing.base,
    sectionGap: spacing.xl,
  },

  icon: {
    xs: 14,
    sm: 18,
    md: 22,
    lg: 28,
    xl: 36,
    "2xl": 48,
  },

  tabBar: {
    height: 64,
    iconSize: 22,
    labelSize: 12,
  },
} as const;

// ---------------------------------------------------------------------------
// 12. LAYOUT BREAKPOINTS AND COMMON SIZES
// ---------------------------------------------------------------------------

export const layout = {
  contentMaxWidth: 600,
  screenGutter: 16,
  cardGap: 12,
  listItemGap: 12,
  sectionGap: 24,
  avatar: {
    sm: 32,
    md: 40,
    lg: 56,
    xl: 72,
  },
  touchTarget: {
    minimum: 44, // Minimum recommended interactive target dimension.
    comfortable: 48,
  },
} as const;

// ---------------------------------------------------------------------------
// 13. THEME TYPES
// ---------------------------------------------------------------------------

export type AppTheme = typeof lightTheme;
export type ThemeMode = "light" | "dark";

// Use this helper when selecting the active theme.
export const getTheme = (mode: ThemeMode) =>
  mode === "dark" ? darkTheme : lightTheme;

// ---------------------------------------------------------------------------
// 14. DESIGN RULES FOR THE FOODRESCUE APP
// ---------------------------------------------------------------------------

/**
 * Recommended colour usage:
 *
 * 1. Primary green:
 *    Main CTA buttons, selected tabs, key links, primary icons.
 *
 * 2. Orange:
 *    Secondary actions, small highlights, food-related accents and
 *    important attention cues. Avoid using it for long body text.
 *
 * 3. Mint:
 *    Soft highlighted sections, available-donation accents and subtle
 *    selected states.
 *
 * 4. Warm cream:
 *    Occasional promotional or empty-state backgrounds. Do not use it
 *    behind every screen; the app needs neutral breathing room.
 *
 * 5. Neutrals:
 *    Main backgrounds, cards, dividers, input borders and text hierarchy.
 *
 * Screen guidance:
 * - Discover: neutral background, white donation cards, green availability
 *   status, orange used sparingly for time-sensitive pickup cues.
 * - Donation details: large food image area, clear quantity and pickup
 *   information, one dominant green Reserve button.
 * - Create donation: calm white/neutral form surfaces, green focus states,
 *   clear validation messages.
 * - My reservations: status chips use statusColors and always include text.
 * - Confirmation: green success treatment, reservation reference prominent.
 *
 * Avoid:
 * - Large green-to-orange gradients across every screen.
 * - Using orange for every button. It weakens action hierarchy.
 * - Using different greens for the same interaction across screens.
 * - Low-contrast grey text on coloured cards.
 * - Communicating status only through colour.
 */
