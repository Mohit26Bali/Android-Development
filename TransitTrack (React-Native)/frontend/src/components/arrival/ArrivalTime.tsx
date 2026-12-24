import { View } from "react-native";

import type { Arrival } from "../../models/live";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Txt } from "../common/Txt";
import { arrivalSpoken, arrivalWords, confidenceLabel, confidenceTone } from "./arrivalText";
import { ConfidenceMark } from "./ConfidenceMark";

/** An arrival time in a list, always together with how sure it is. */
export function ArrivalTime({ arrival }: { arrival: Arrival }) {
  const s = useStyles();
  const { value, unit } = arrivalWords(arrival);
  const tone = arrival.confidence === "LIVE" || arrival.confidence === "AGEING" ? "text" : "muted";
  return (
    <View accessible accessibilityLabel={arrivalSpoken(arrival)} style={s.box}>
      <View style={s.value}>
        <Txt variant="title" tone={tone} style={s.digits} maxFontSizeMultiplier={1.4}>{value}</Txt>
        {unit ? <Txt variant="small" tone={tone} maxFontSizeMultiplier={1.4}>{unit}</Txt> : null}
      </View>
      <View style={s.level}>
        <ConfidenceMark level={arrival.confidence} />
        <Txt variant="small" tone={confidenceTone[arrival.confidence]} maxFontSizeMultiplier={1.4}>{confidenceLabel[arrival.confidence]}</Txt>
      </View>
    </View>
  );
}

const useStyles = createStyles(() => ({
  box: { alignItems: "flex-end" },
  value: { flexDirection: "row", alignItems: "baseline", gap: space.xs },
  digits: { fontVariant: ["tabular-nums"] },
  level: { flexDirection: "row", alignItems: "center", gap: 6 },
}));
