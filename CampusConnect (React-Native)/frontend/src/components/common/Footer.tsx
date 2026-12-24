import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";

/** Keeps the main button in reach of the thumb. inset = false above the tab bar. */
export function Footer({ children, inset = true }: { children: ReactNode; inset?: boolean }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return <View style={[s.footer, { paddingBottom: space.m + (inset ? insets.bottom : 0) }]}>{children}</View>;
}

const useStyles = createStyles((c) => ({
  footer: { paddingHorizontal: space.screen, paddingTop: space.m, gap: space.s, backgroundColor: c.background, borderTopWidth: 1, borderTopColor: c.border },
}));
