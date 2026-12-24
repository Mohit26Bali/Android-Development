import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";

import type { Status, Summary } from "../../models/pickup";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { StatusLabel } from "./StatusLabel";

/** The three counts of the dashboard. For a signed-in person each one opens that list. */
export function Counts({ summary, open }: { summary: Summary; open: boolean }) {
  const s = useStyles();
  const navigation = useNavigation();
  const all: [Status, number][] = [["REQUESTED", summary.requested], ["SCHEDULED", summary.scheduled], ["COLLECTED", summary.collected]];
  return (
    <View style={s.row}>
      {all.map(([status, n]) => (
        <Press key={status} disabled={!open} style={s.cell} accessibilityLabel={`${n} ${status.toLowerCase()}`} onPress={() => navigation.navigate("Tabs", { screen: "Pickups", params: { status } })}>
          <Txt variant="number" maxFontSizeMultiplier={1.3}>{n}</Txt>
          <StatusLabel status={status} />
        </Press>
      ))}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", borderTopWidth: 2, borderTopColor: c.action },
  cell: { flex: 1, paddingVertical: space.m },
}));
