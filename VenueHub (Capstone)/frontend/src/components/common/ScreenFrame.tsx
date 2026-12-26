/**
 * ScreenFrame.tsx: the plain frame for screens that scroll or list by themselves.
 *
 * Layer:   component (layout only)
 * Uses:    theme, react-native-safe-area-context
 * Used by: FacilitiesScreen, FacilityDetailScreen, AccountScreen
 * Why:     ScreenContainer is for forms (it scrolls and avoids the keyboard). A list or a detail page has its own
 *          scrolling, and nesting scroll views is a bug, so these screens use this frame: just the background and
 *          the safe areas. Pass `edges` to choose which sides keep clear of the system bars (the tab bar already
 *          covers the bottom on tab screens).
 */
import { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/theme";

export function ScreenFrame({ children, edges = ["top"] }: { children: ReactNode; edges?: Edge[] }) {
  return (
    <SafeAreaView style={styles.frame} edges={edges}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: colors.background },
});
