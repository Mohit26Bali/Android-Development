import { View } from "react-native";

import type { Key } from "../../hooks/useWeighForm";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";

const rows: Key[][] = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], [".", "0", "back"]];

/** Large keys, for gloves and for standing up. */
export function Keypad({ onKey }: { onKey: (key: Key) => void }) {
  const s = useStyles();
  return (
    <View style={s.pad}>
      {rows.map((row) => (
        <View key={row[0]} style={s.row}>
          {row.map((k) => (
            <Press key={k} onPress={() => onKey(k)} accessibilityLabel={k === "back" ? "Delete" : k === "." ? "Point" : k} style={s.key}>
              {k === "back" ? <Icon name="backspace-outline" size={26} /> : <Txt variant="number" maxFontSizeMultiplier={1.1}>{k}</Txt>}
            </Press>
          ))}
        </View>
      ))}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  pad: { gap: space.s },
  row: { flexDirection: "row", gap: space.s },
  key: { flex: 1, height: 58, borderRadius: radius.control, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", overflow: "hidden" },
}));
