/**
 * BarChart.tsx: a simple bar chart drawn with react-native-svg: vertical bars, a label under some of them, the biggest value on top.
 *
 * Layer:   component
 * Uses:    react-native-svg, theme
 * Used by: AdminDashboardScreen (bookings per day, busiest hours)
 * Why:     two charts and no charting library: a library would add weight and a native dependency for a handful of bars. The
 *          "strong" bar (today, or the busiest hour) is solid teal and the rest are light, and a text summary is spoken for screen readers because a picture of bars says nothing to them.
 */
import { useState } from "react";
import { LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import Svg, { G, Rect, Text as SvgText } from "react-native-svg";

import { colors, space, type } from "@/theme";

export interface Bar {
  label: string;
  value: number;
  strong?: boolean;
}

interface Props {
  bars: Bar[];
  /** Show a label under every n-th bar. */
  labelEvery?: number;
  height?: number;
  summary: string;
}

export function BarChart({ bars, labelEvery = 1, height = 150, summary }: Props) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...bars.map((b) => b.value));
  const plotH = height - 22;
  const slot = width / Math.max(1, bars.length);
  const barW = Math.max(3, slot * 0.62);
  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={summary}>
      <Text style={styles.max}>Most: {max}</Text>
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Rect x={0} y={plotH} width={width} height={1} fill={colors.border} />
          {bars.map((b, i) => {
            const h = b.value === 0 ? 0 : Math.max(3, (b.value / max) * (plotH - 6));
            const x = i * slot + (slot - barW) / 2;
            return (
              <G key={i}>
                <Rect x={x} y={plotH - h} width={barW} height={h} rx={3} fill={b.strong ? colors.primary : colors.highlight} opacity={b.strong ? 1 : 0.55} />
                {i % labelEvery === 0 ? (
                  <SvgText x={x + barW / 2} y={height - 5} fontSize={10} fill={colors.textMuted} textAnchor="middle">{b.label}</SvgText>
                ) : null}
              </G>
            );
          })}
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  max: { ...type.caption, color: colors.textMuted, marginBottom: space[1] },
});
