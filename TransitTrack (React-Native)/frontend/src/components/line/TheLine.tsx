import { useColorScheme, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";

import type { RouteLive } from "../../models/live";
import type { RouteStop } from "../../models/route";
import { lineColor } from "../../theme/color";
import { createStyles, useColors } from "../../theme/useTheme";
import { BusMarker } from "./BusMarker";
import { placeAt } from "./lineGeometry";
import { StopRow } from "./StopRow";

const X = 22;
export const RAIL_WIDTH = 44;

interface Props {
  stops: RouteStop[];
  live: RouteLive | undefined;
  color: string;
  selectedStopId: number | undefined;
  onSelect: (stopId: number) => void;
}

/**
 * The route as a line with the bus on it.
 * Solid ahead of a bus we can see, dashed where we are only guessing.
 */
export function TheLine({ stops, live, color, selectedStopId, onSelect }: Props) {
  const s = useStyles();
  const colors = useColors();
  const dark = useColorScheme() === "dark";
  const { fontScale } = useWindowDimensions();
  const rowHeight = Math.round(72 * Math.min(Math.max(fontScale, 1), 1.8));
  const height = rowHeight * stops.length;
  const first = rowHeight / 2;
  const last = height - rowHeight / 2;

  const vehicles = live?.vehicles ?? [];
  const rear = vehicles[vehicles.length - 1]; // the bus furthest behind: the line is alive from there on
  const y = rear ? placeAt(rear.metres, stops, first, rowHeight) : first;
  const tracked = vehicles.some((v) => v.confidence === "LIVE" || v.confidence === "AGEING");
  const ink = lineColor(color, dark);

  return (
    <View style={s.line} accessibilityRole="radiogroup">
      <Svg width={RAIL_WIDTH} height={height} style={s.rail}>
        <Line x1={X} x2={X} y1={first} y2={last} stroke={colors.border} strokeWidth={8} strokeLinecap="round" />
        <Line x1={X} x2={X} y1={y} y2={last} stroke={ink} strokeWidth={tracked ? 8 : 4} strokeDasharray={tracked ? undefined : "1 10"} strokeLinecap="round" />
        {stops.map((stop, i) => {
          const mine = stop.stopId === selectedStopId;
          const cy = i * rowHeight + first;
          const passed = !!rear && cy < y;
          return <Circle key={stop.stopId} cx={X} cy={cy} r={mine ? 11 : 7} fill={mine ? ink : colors.background} stroke={passed && !mine ? colors.muted : ink} strokeWidth={3} />;
        })}
        {stops.map((stop, i) =>
          stop.stopId === selectedStopId ? <Circle key="me" cx={X} cy={i * rowHeight + first} r={5} fill={colors.background} /> : null,
        )}
      </Svg>
      {vehicles.map((v, i) => (
        <BusMarker key={i} y={placeAt(v.metres, stops, first, rowHeight)} reachY={placeAt(v.reachMetres, stops, first, rowHeight)} confidence={v.confidence} color={color} />
      ))}
      {stops.map((stop, i) => (
        <StopRow key={stop.stopId} stop={stop} arrival={live?.arrivals[i]} height={rowHeight} selected={stop.stopId === selectedStopId} onPress={() => onSelect(stop.stopId)} />
      ))}
    </View>
  );
}

const useStyles = createStyles(() => ({
  line: { position: "relative" },
  rail: { position: "absolute", left: 0, top: 0 },
}));
