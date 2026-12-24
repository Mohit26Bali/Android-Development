import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ReactNode } from "react";
import { View } from "react-native";

import { space, BRAND } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Logo } from "../common/Logo";
import { Txt } from "../common/Txt";
import { CertaintyPanel } from "../panel/CertaintyPanel";
import { ExampleLine, useExample } from "./ExampleLine";

/** The coloured half of the welcome screen, with the example that keeps playing. */
export function WelcomePanel({ title, action }: { title: string; action: ReactNode }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const scene = useExample();
  return (
    <CertaintyPanel color={BRAND} confidence={scene.vehicle.confidence} style={[s.panel, { paddingTop: insets.top + space.s }]}>
      <View style={s.top}>
        <View style={s.brand}>
          <Logo size={44} />
          <Txt variant="heading" tone="onRoute">TransitTrack</Txt>
        </View>
        {action}
      </View>
      <Txt variant="number" tone="onRoute" style={s.title} accessibilityRole="header" maxFontSizeMultiplier={1.3}>{title}</Txt>
      <View style={s.example}>
        <Txt variant="label" tone="onRouteMuted">Example</Txt>
        <ExampleLine scene={scene} color={BRAND} />
      </View>
    </CertaintyPanel>
  );
}

const useStyles = createStyles(() => ({
  panel: { flexGrow: 1, paddingHorizontal: space.screen, paddingBottom: space.xl, gap: space.s, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginRight: -space.m },
  brand: { flexDirection: "row", alignItems: "center", gap: space.m },
  title: { fontSize: 46, lineHeight: 50 },
  example: { flexGrow: 1, justifyContent: "center", gap: space.xs, paddingTop: space.xl },
}));
