import { View } from "react-native";

import type { Arrival } from "../../models/live";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { arrivalSpoken, arrivalWords } from "../arrival/arrivalText";
import { Bump } from "../common/Bump";
import { Txt } from "../common/Txt";

/** The one number the app exists for. A new value makes it jump a little, so the eye is drawn only when something changed. */
export function HeroTime({ arrival }: { arrival: Arrival }) {
  const s = useStyles();
  const { value, unit } = arrivalWords(arrival);
  return (
    <View accessible accessibilityLabel={arrivalSpoken(arrival)}>
      <Bump on={value} style={s.row}>
        <Txt variant="hero" tone="onRoute" style={s.digits} maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Txt>
        {unit ? <Txt variant="title" tone="onRoute" maxFontSizeMultiplier={1.4}>{unit}</Txt> : null}
      </Bump>
    </View>
  );
}

const useStyles = createStyles(() => ({
  row: { flexDirection: "row", alignItems: "baseline", gap: space.s },
  digits: { fontVariant: ["tabular-nums"], flexShrink: 1 },
}));
