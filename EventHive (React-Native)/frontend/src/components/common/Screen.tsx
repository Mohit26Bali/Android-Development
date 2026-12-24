import type { ReactNode } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { space } from "../../theme/tokens";
import { useColors } from "../../theme/useTheme";
import { usePullToRefresh } from "../../hooks/usePullToRefresh";

interface Props {
  children: ReactNode;
  onRefresh?: () => Promise<unknown>;
  /** False on tab screens, where the tab bar already keeps clear of the phone's bottom edge. */
  bottomInset?: boolean;
}

/** A scrolling screen with the app's margins. */
export function Screen({ children, onRefresh, bottomInset = true }: Props) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const pull = usePullToRefresh(onRefresh);
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: space.screen, paddingTop: space.s, paddingBottom: space.xl + (bottomInset ? insets.bottom : 0), gap: space.xl }}
      refreshControl={
        onRefresh ? <RefreshControl refreshing={pull.refreshing} onRefresh={pull.refresh} colors={[colors.action]} tintColor={colors.action} /> : undefined
      }
    >
      {children}
    </ScrollView>
  );
}
