import { useState, useMemo } from "react";

import { StyleSheet, View } from "react-native";

import { BarChart } from "react-native-gifted-charts";

import { PRIMARY, TEXT, TEXT_MUTED } from "../utils/chartColors";
import { Text } from "../../../components/themed";
import { useTheme, type Theme } from "../../../theme";

// One bar of the chart. The screen decides the texts, so the same chart
// can draw rupees (customer) or order counts (admin).
export type TrendBar = {
  label: string; // full name, shown when the bar is tapped: "19 Dec"
  axisLabel: string; // short text under the bar: "19 Dec" or "Dec"
  value: number; // the height of the bar
  caption: string; // shown when tapped: "₹12,000 · 3 orders"
};

type Props = {
  bars: TrendBar[];
  color?: string;
  // Text for the numbers on the left side: "₹12K" or "5"
  formatAxis: (value: number) => string;
  // Shown above the bars until one is tapped
  hint?: string;
};

const CHART_HEIGHT = 200;
const AXIS_WIDTH = 46; // room for the numbers on the left
const LABEL_WIDTH = 42; // room one x-axis label needs, in pixels

// A bar chart with one bar per day, week or month. Tap a bar to see its
// details above the chart; tap it again to let go. It measures the width it
// is given, so it fits any phone: bars get thinner, and only as many labels
// as fit are shown under them.
export default function TrendChart({
  bars,
  color = PRIMARY,
  formatAxis,
  hint = "Tap a bar for details",
}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(-1);

  const selectedBar =
    selected >= 0 && selected < bars.length ? bars[selected] : null;

  // How wide each bar's slot is, so that all bars fit in the width
  const slot = Math.max(
    (width - AXIS_WIDTH - 12) / Math.max(bars.length, 1),
    4,
  );
  const barWidth = Math.max(Math.floor(slot * 0.62), 3);
  const spacing = slot - barWidth;

  // Show a label under every k-th bar, so the labels never overlap
  const every = Math.max(Math.ceil(LABEL_WIDTH / slot), 1);
  const labelWidth = slot * every;

  const { max, step } = niceScale(Math.max(...bars.map((bar) => bar.value), 0));

  const data = bars.map((bar, index) => {
    const showLabel = index % every === 0;

    return {
      value: bar.value,
      // The tapped bar is solid, the others fade a little
      frontColor: selected < 0 || selected === index ? color : color + "66",
      label: showLabel ? bar.axisLabel : "",
      labelWidth,
      labelTextStyle: {
        color: TEXT_MUTED,
        fontSize: 10,
        textAlign: "center" as const,
        // The label box is wider than the bar; move it so it sits under the bar
        transform: [{ translateX: (barWidth - labelWidth) / 2 }],
      },
      // Tap the same bar again to let go of it
      onPress: () => setSelected((current) => (current === index ? -1 : index)),
    };
  });

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {/* What was tapped, or a hint */}
      <View style={styles.info}>
        {selectedBar ? (
          <>
            <Text style={styles.infoTitle}>{selectedBar.label}</Text>
            <Text style={styles.infoCaption}>{selectedBar.caption}</Text>
          </>
        ) : (
          <Text style={styles.hint}>{hint}</Text>
        )}
      </View>

      {width > 0 ? (
        <BarChart
          data={data}
          width={Math.max(width - AXIS_WIDTH - 8, 10)}
          height={CHART_HEIGHT}
          barWidth={barWidth}
          spacing={spacing}
          initialSpacing={spacing / 2}
          endSpacing={0}
          disableScroll
          maxValue={max}
          noOfSections={4}
          stepValue={step}
          formatYLabel={(label: string) => formatAxis(Number(label))}
          yAxisLabelWidth={AXIS_WIDTH}
          yAxisTextStyle={styles.axisText}
          yAxisThickness={0}
          xAxisThickness={1}
          xAxisColor="#cccccc"
          rulesColor="#eeeeee"
          barBorderTopLeftRadius={3}
          barBorderTopRightRadius={3}
          isAnimated
          animationDuration={400}
        />
      ) : null}
    </View>
  );
}

// Picks a tidy top number for the axis, split into 4 equal steps:
// the biggest bar 27 -> top 40 (steps of 10); 3 -> top 4 (steps of 1)
function niceScale(biggest: number): { max: number; step: number } {
  if (biggest <= 0) return { max: 4, step: 1 };

  const magnitude = Math.pow(10, Math.floor(Math.log10(biggest)));
  const options = [1, 2, 2.5, 4, 5, 8, 10];
  const factor = options.find((option) => option * magnitude >= biggest) ?? 10;
  const max = factor * magnitude;

  return { max, step: max / 4 };
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    info: {
      minHeight: 40,
      justifyContent: "center",
      marginBottom: 8,
    },
    infoTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: TEXT,
    },
    infoCaption: {
      fontSize: 13,
      color: TEXT_MUTED,
    },
    hint: {
      fontSize: 13,
      color: TEXT_MUTED,
    },
    axisText: {
      fontSize: 10,
      color: TEXT_MUTED,
    },
  });
