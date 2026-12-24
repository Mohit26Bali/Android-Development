import type { ReactNode } from "react";
import { View } from "react-native";

import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Pegboard } from "./Pegboard";

/** A piece of the board with one thing on it. */
export function Panel({ children }: { children: ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.panel}>
      <Pegboard />
      {children}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  panel: { alignItems: "center", paddingVertical: space.xl, borderRadius: radius.card, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
}));
