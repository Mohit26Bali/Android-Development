import { View } from "react-native";

import type { Status } from "../../models/pickup";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";
import { StatusLabel } from "./StatusLabel";
import { statusWord } from "./status";

const steps: Status[] = ["REQUESTED", "SCHEDULED", "COLLECTED"];

/** How far a pickup has come. */
export function StatusSteps({ status }: { status: Status }) {
  const s = useStyles();
  if (status === "CANCELLED") return <StatusLabel status={status} />;
  const at = steps.indexOf(status);
  return (
    <View style={s.row} accessible accessibilityLabel={`Step ${at + 1} of 3: ${statusWord[status]}`}>
      {steps.map((step, i) => (
        <View key={step} style={s.step}>
          <View style={[s.bar, i <= at && s.done]} />
          <View style={s.name}>
            {i <= at ? <Icon name="check-bold" size={14} /> : null}
            <Txt variant={i === at ? "label" : "small"} tone={i <= at ? "text" : "muted"} maxFontSizeMultiplier={1.3}>{statusWord[step]}</Txt>
          </View>
        </View>
      ))}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", gap: space.xs },
  step: { flex: 1, gap: space.xs },
  bar: { height: 6, borderRadius: 2, backgroundColor: c.border },
  done: { backgroundColor: c.action },
  name: { flexDirection: "row", alignItems: "center", gap: 3 },
}));
