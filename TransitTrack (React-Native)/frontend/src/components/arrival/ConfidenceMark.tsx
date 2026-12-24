import { View } from "react-native";

import type { Confidence } from "../../models/live";
import { light } from "../../theme/tokens";
import { createStyles, useColors } from "../../theme/useTheme";

/** Each level has its own shape, so it does not depend on seeing colour: dot, long pill, dashed ring, empty ring. */
export function ConfidenceMark({ level, onLight = false }: { level: Confidence; onLight?: boolean }) {
  const s = useStyles();
  const theme = useColors();
  const c = onLight ? light : theme;
  const look = {
    LIVE: { backgroundColor: c.live, borderColor: c.live },
    AGEING: { width: 22, backgroundColor: c.ageing, borderColor: c.ageing },
    ESTIMATED: { borderColor: c.muted, borderStyle: "dashed" },
    SCHEDULED: { borderColor: c.muted },
  } as const;
  return <View style={[s.base, look[level]]} />;
}

const useStyles = createStyles(() => ({ base: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 } }));
