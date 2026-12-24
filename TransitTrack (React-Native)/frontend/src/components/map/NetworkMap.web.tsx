import { useState } from "react";
import { useColorScheme, View } from "react-native";
import Svg, { Circle, G, Polyline, Text as SvgText } from "react-native-svg";

import { lineColor } from "../../theme/color";
import { useColors } from "../../theme/useTheme";
import { pathBetween, pointAt } from "../../utils/path";
import type { NetworkMapProps } from "./types";

/** react-native-maps does not run in a browser, so the web preview draws the same network without a map behind it. */
export function NetworkMap({ data, buses, routeId, stopId, onStop, me }: NetworkMapProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const colors = useColors();
  const dark = useColorScheme() === "dark";
  const all = data.routes.flatMap((r) => r.path);
  const south = Math.min(...all.map((p) => p[0]));
  const north = Math.max(...all.map((p) => p[0]));
  const west = Math.min(...all.map((p) => p[1]));
  const east = Math.max(...all.map((p) => p[1]));
  const shrink = Math.cos((south * Math.PI) / 180);
  const scale = Math.min((size.width - 60) / ((east - west) * shrink || 1), (size.height - 300) / (north - south || 1));
  const xy = (p: readonly number[]) => [30 + (p[1]! - west) * shrink * scale, 140 + (north - p[0]!) * scale] as const;
  const line = (points: readonly (readonly number[])[]) => points.map((p) => xy(p).join(",")).join(" ");
  return (
    <View style={{ position: "absolute", inset: 0 }} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <Svg width={size.width} height={size.height}>
        {data.routes.map((r) => (
          <Polyline key={r.id} points={line(r.path)} fill="none" stroke={lineColor(r.color, dark)} strokeWidth={6} strokeOpacity={routeId === undefined || r.id === routeId ? 1 : 0.2} />
        ))}
        {data.stops.filter((x) => routeId === undefined || x.routeIds.includes(routeId)).map((x) => {
          const [cx, cy] = xy([x.latitude, x.longitude]);
          return <Circle key={x.id} cx={cx} cy={cy} r={x.id === stopId ? 11 : 7} fill={colors.surface} stroke={colors.text} strokeWidth={x.id === stopId ? 6 : 3} onPress={() => onStop(x.id)} />;
        })}
        {me ? <Circle cx={xy(me)[0]} cy={xy(me)[1]} r={8} fill="#1A73E8" stroke="#FFFFFF" strokeWidth={3} /> : null}
        {buses.flatMap((b) => {
          const route = data.routes.find((r) => r.id === b.routeId);
          if (!route || (routeId !== undefined && b.routeId !== routeId)) return [];
          return b.vehicles.map((v, i) => {
            const [cx, cy] = xy(pointAt(route.path, v.metres));
            const color = v.confidence === "LIVE" ? route.color : v.confidence === "AGEING" ? colors.ageing : colors.muted;
            return (
              <G key={`${b.routeId}-${i}`}>
                <Polyline points={line(pathBetween(route.path, v.metres, v.reachMetres))} fill="none" stroke={color} strokeWidth={16} strokeLinecap="round" />
                <Circle cx={cx} cy={cy} r={16} fill={color} stroke="#FFFFFF" strokeWidth={2} />
                <SvgText x={cx} y={cy + 4} fill="#FFFFFF" fontSize={12} fontWeight="bold" textAnchor="middle">{route.routeNumber}</SvgText>
              </G>
            );
          });
        })}
      </Svg>
    </View>
  );
}
