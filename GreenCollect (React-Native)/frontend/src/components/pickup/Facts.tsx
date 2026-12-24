import { Linking, View } from "react-native";

import type { Pickup } from "../../models/pickup";
import { useRole } from "../../state/sessionStore";
import { space, TOUCH } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { openDirections } from "../../utils/place";
import { Icon, type IconName } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";

const repeats = { NONE: "", WEEKLY: "Every week", FORTNIGHTLY: "Every two weeks", MONTHLY: "Every month" };

/** Where, who and anything the collector should know. */
export function Facts({ pickup: p }: { pickup: Pickup }) {
  const s = useStyles();
  const role = useRole();
  const d = p.details;
  const row = (icon: IconName, text: string) => (
    <View key={icon} style={s.row}>
      <Icon name={icon} tone="muted" />
      <Txt style={s.text} selectable>{text}</Txt>
    </View>
  );
  return (
    <View>
      {d ? row("map-marker-outline", `${d.address}, ${p.area}`) : row("map-marker-off-outline", `In ${p.area}. The address is shown to whoever takes this pickup.`)}
      {d && role === "COLLECTOR" ? (
        <Press style={s.row} accessibilityLabel="Directions" onPress={() => openDirections(p)}>
          <Icon name="directions" />
          <Txt variant="strong" style={s.text}>Directions</Txt>
        </Press>
      ) : null}
      {d && role === "COLLECTOR" ? (
        <Press style={s.row} accessibilityLabel={`Call ${d.requesterName}`} onPress={() => void Linking.openURL(`tel:${d.contact.replace(/[^+0-9]/g, "")}`).catch(() => {})}>
          <Icon name="phone" />
          <Txt variant="strong" style={s.text}>Call {d.requesterName}</Txt>
        </Press>
      ) : d ? row("account-outline", `${d.requesterName}, ${d.contact}`) : null}
      {d?.collectorName && role !== "COLLECTOR" ? row("truck-outline", `Collector: ${d.collectorName}`) : null}
      {d?.instructions ? row("message-text-outline", d.instructions) : null}
      {p.repeatEvery !== "NONE" ? row("repeat", repeats[p.repeatEvery]) : null}
      {d ? row("tag-outline", d.reference) : null}
    </View>
  );
}

const useStyles = createStyles(() => ({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: TOUCH, paddingVertical: space.xs },
  text: { flex: 1 },
}));
