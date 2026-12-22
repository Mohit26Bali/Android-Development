import { StyleSheet, View } from "react-native";

import { GRID_LINE, TEXT, TEXT_MUTED } from "../utils/chartColors";
import { useMemo } from "react";
import { Text } from "../../../components/themed";
import { useTheme, type Theme } from "../../../theme";

// One row of the legend. The texts come in already formatted.
export type LegendItem = {
  label: string; // "Smartphone"
  color: string; // the same colour as its slice
  value: string; // "₹8,29,980"
  detail?: string; // small text under the label, e.g. "4 orders · 55.2%"
};

type Props = {
  items: LegendItem[];
};

// The colour key under a pie: a coloured dot, the name, and the amount.
// It reads better than labels squeezed onto the slices, and it lists
// small slices too.
export default function LegendList({ items }: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <View
          key={`${item.label}-${index}`}
          style={[styles.row, index > 0 && styles.rowDivider]}
        >
          <View style={[styles.dot, { backgroundColor: item.color }]} />

          <View style={styles.names}>
            <Text style={styles.label} numberOfLines={1}>
              {item.label}
            </Text>
            {item.detail ? (
              <Text style={styles.detail} numberOfLines={1}>
                {item.detail}
              </Text>
            ) : null}
          </View>

          <Text style={styles.value}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    list: {
      marginTop: 8,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
    },
    rowDivider: {
      borderTopWidth: 1,
      borderTopColor: GRID_LINE,
    },
    dot: {
      width: 12,
      height: 12,
      borderRadius: 6,
      marginRight: 10,
    },
    // flex: 1 lets the name take the free space, so the amount stays on the
    // right and a long name is cut with "..." instead of pushing it off screen
    names: {
      flex: 1,
      marginRight: 8,
    },
    label: {
      fontSize: 14,
      fontWeight: "600",
      color: TEXT,
    },
    detail: {
      marginTop: 1,
      fontSize: 12,
      color: TEXT_MUTED,
    },
    value: {
      fontSize: 14,
      fontWeight: "700",
      color: TEXT,
    },
  });
