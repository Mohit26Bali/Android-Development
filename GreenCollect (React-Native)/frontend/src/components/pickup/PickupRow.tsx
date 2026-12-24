import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";

import type { Pickup } from "../../models/pickup";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { amountOf, materialNames } from "../../utils/amount";
import { MiniBale } from "../bale/MiniBale";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { statusIcon, statusWord, whenText } from "./status";

/** One pickup in a list. For collectors and managers the address leads, for residents the date. */
export function PickupRow({ pickup: p, showWho = false }: { pickup: Pickup; showWho?: boolean }) {
  const s = useStyles();
  const navigation = useNavigation();
  const title = showWho ? (p.details?.address ?? `Somewhere in ${p.area}`) : whenText(p);
  const detail = showWho ? whenText(p) : materialNames(p);
  return (
    <Press
      style={s.row}
      onPress={() => navigation.navigate("PickupDetails", { id: p.id, reference: p.details?.reference })}
      accessibilityLabel={`${title}. ${detail}. ${statusWord[p.status]}, ${amountOf(p)}`}
    >
      <MiniBale pickup={p} />
      <View style={s.text}>
        <Txt variant="strong" numberOfLines={1}>{title}</Txt>
        <Txt variant="small" tone="muted" numberOfLines={1}>{detail}</Txt>
      </View>
      <View style={s.end}>
        <Txt variant="label">{amountOf(p)}</Txt>
        <Icon name={statusIcon[p.status]} size={18} tone="muted" />
      </View>
    </Press>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", alignItems: "center", gap: space.s, minHeight: 72, paddingVertical: space.m, borderBottomWidth: 1, borderBottomColor: c.border },
  text: { flex: 1 },
  end: { alignItems: "flex-end", gap: 2 },
}));
