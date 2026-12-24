import type { ReactNode } from "react";
import { View } from "react-native";

import { space } from "../../theme/tokens";
import { Txt } from "./Txt";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.xs }}>
      <Txt variant="heading" accessibilityRole="header">{title}</Txt>
      {children}
    </View>
  );
}
