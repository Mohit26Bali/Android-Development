import { useIsFocused } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";

/** The midnight block at the top of a screen. headerRoom: keeps clear of a see-through header with the back button. */
export function Panel({ children, headerRoom = 0 }: { children: ReactNode; headerRoom?: number }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  return (
    <View style={[s.panel, { paddingTop: insets.top + headerRoom + space.s }]}>
      {focused ? <StatusBar style="light" /> : null}
      {children}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  panel: { backgroundColor: c.panel, paddingHorizontal: space.screen, paddingBottom: space.xl, gap: space.l, borderBottomLeftRadius: radius.panel, borderBottomRightRadius: radius.panel },
}));
