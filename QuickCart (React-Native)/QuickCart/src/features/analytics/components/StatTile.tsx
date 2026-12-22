import { StyleSheet, View } from "react-native";

import { PRIMARY_DARK, PRIMARY_LIGHT, TEXT_MUTED } from "../utils/chartColors";
import { useMemo } from "react";
import { Text } from "../../../components/themed";
import { useTheme, type Theme } from "../../../theme";

// A small summary box: a big value with a short label under it.
//   ┌──────────┐
//   │ ₹4,89,008│
//   │ Spent    │
//   └──────────┘
// Several tiles sit side by side in a row. Each one takes an equal share of
// the width, so they fit any screen size.
type Props = {
  label: string;
  value: string; // already formatted, e.g. formatRupees(...)
};

export default function StatTile({ label, value }: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <View style={styles.tile}>
      {/* adjustsFontSizeToFit shrinks a long amount instead of cutting it off */}
      <Text
        style={styles.value}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {value}
      </Text>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    tile: {
      flex: 1,
      backgroundColor: PRIMARY_LIGHT,
      borderRadius: 10,
      paddingVertical: 12,
      paddingHorizontal: 10,
      alignItems: "center",
    },
    value: {
      fontSize: 18,
      fontWeight: "700",
      color: PRIMARY_DARK,
    },
    label: {
      marginTop: 2,
      fontSize: 12,
      color: TEXT_MUTED,
    },
  });
