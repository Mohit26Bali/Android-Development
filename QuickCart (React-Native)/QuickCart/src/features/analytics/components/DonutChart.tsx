import { useMemo, useState } from "react";

import { StyleSheet, View } from "react-native";

import { PieChart } from "react-native-gifted-charts";

import { formatPercent, formatRupees } from "../utils/chartFormat";
import { PRIMARY_DARK, TEXT, TEXT_MUTED } from "../utils/chartColors";
import { Text } from "../../../components/themed";
import { useTheme, type Theme } from "../../../theme";

// One slice of the donut. The colour comes from chartColors.ts.
export type DonutSlice = {
  label: string; // "Smartphone" or "Dec 2026"
  value: number; // the money (rupees)
  color: string;
};

type Props = {
  slices: DonutSlice[];
  // Shown in the middle while no slice is tapped, e.g. "Total spent"
  centerLabel: string;
  // How the amount is written. Defaults to ₹4,89,008
  formatValue?: (value: number) => string;
};

// An interactive donut (a pie with a hole). Tap a slice: it pops out and the
// middle shows its name, amount and share. Tap it again to go back to the total.
// Its size follows the width it is given, so it fits any phone.
export default function DonutChart({
  slices,
  centerLabel,
  formatValue = formatRupees,
}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [width, setWidth] = useState(0);
  // The tapped slice, or -1 when none is tapped
  const [selected, setSelected] = useState(-1);

  // A slice worth 0 has no size, so leave it out of the drawing
  const visible = useMemo(
    () => slices.filter((slice) => slice.value > 0),
    [slices],
  );
  const total = visible.reduce((sum, slice) => sum + slice.value, 0);

  // A new set of slices (another period or screen) starts with nothing tapped
  const selectedSlice =
    selected >= 0 && selected < visible.length ? visible[selected] : null;

  const data = useMemo(
    () => visible.map((slice) => ({ value: slice.value, color: slice.color })),
    [visible],
  );

  // The donut plus the part that pops out must fit the width, and stay
  // reasonable on a tablet
  const radius = Math.floor(Math.min(width, 320) / 2 / 1.1);
  const innerRadius = Math.round(radius * 0.62);

  function renderCenter() {
    const percent = selectedSlice ? (selectedSlice.value / total) * 100 : null;

    return (
      <View style={[styles.center, { width: innerRadius * 1.6 }]}>
        <Text style={styles.centerLabel} numberOfLines={2}>
          {selectedSlice ? selectedSlice.label : centerLabel}
        </Text>
        <Text
          style={styles.centerValue}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {formatValue(selectedSlice ? selectedSlice.value : total)}
        </Text>
        {percent !== null ? (
          <Text style={styles.centerPercent}>{formatPercent(percent)}</Text>
        ) : null}
      </View>
    );
  }

  return (
    // onLayout tells us how wide the card really is, so the donut can fit it
    <View
      style={styles.container}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {radius > 0 ? (
        <PieChart
          data={data}
          donut
          radius={radius}
          innerRadius={innerRadius}
          innerCircleColor="#ffffff"
          extraRadius={Math.round(radius / 10)}
          focusedPieIndex={selected}
          onPress={(_item: unknown, index: number) =>
            // Tap the same slice again to let go of it
            setSelected((current) => (current === index ? -1 : index))
          }
          isAnimated
          animationDuration={500}
          centerLabelComponent={renderCenter}
        />
      ) : null}
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: {
      alignItems: "center",
      paddingVertical: 8,
    },
    center: {
      alignItems: "center",
      justifyContent: "center",
    },
    centerLabel: {
      fontSize: 12,
      color: TEXT_MUTED,
      textAlign: "center",
    },
    centerValue: {
      marginTop: 2,
      fontSize: 18,
      fontWeight: "700",
      color: PRIMARY_DARK,
    },
    centerPercent: {
      marginTop: 2,
      fontSize: 12,
      fontWeight: "600",
      color: TEXT,
    },
  });
