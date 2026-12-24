import { useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import Svg, { Circle, Line } from "react-native-svg";

import { useBusGlide } from "../../hooks/useBusGlide";
import type { Vehicle } from "../../models/live";
import { Icon } from "../common/Icon";
import { placeAt, type LinePoint } from "./lineGeometry";

const HEIGHT = 40;
const Y = HEIGHT / 2;
const PAD = 18;
const WHITE = "#FFFFFF";

interface Props {
  stops: LinePoint[];
  vehicle?: Vehicle | null;
  myStopId?: number;
  color: string;
  stepMs?: number;
}

/** The route from left to right, in white, to be used on a route colour. Decoration: the text around it says the same. */
export function MiniLine({ stops, vehicle = null, myStopId, color, stepMs }: Props) {
  const [width, setWidth] = useState(0);
  const step = stops.length > 1 ? (width - PAD * 2) / (stops.length - 1) : 0;
  const at = vehicle ? placeAt(vehicle.metres, stops, PAD, step) : PAD;
  const guess = !vehicle || vehicle.confidence === "ESTIMATED";
  return (
    <View
      style={{ height: HEIGHT }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {width > 0 ? (
        <>
          <Svg width={width} height={HEIGHT}>
            <Line x1={PAD} x2={width - PAD} y1={Y} y2={Y} stroke={WHITE} strokeOpacity={0.35} strokeWidth={5} strokeLinecap="round" />
            <Line x1={at} x2={width - PAD} y1={Y} y2={Y} stroke={WHITE} strokeWidth={guess ? 3 : 5} strokeDasharray={guess ? "1 9" : undefined} strokeLinecap="round" />
            {stops.map((stop, i) => {
              const mine = stop.stopId === myStopId;
              return <Circle key={stop.stopId} cx={PAD + i * step} cy={Y} r={mine ? 10 : 5} fill={mine ? WHITE : color} stroke={WHITE} strokeWidth={3} />;
            })}
            {stops.map((stop, i) =>
              stop.stopId === myStopId ? <Circle key="me" cx={PAD + i * step} cy={Y} r={5} fill={color} /> : null,
            )}
          </Svg>
          {vehicle ? <MiniBus at={at} reach={placeAt(vehicle.reachMetres, stops, PAD, step)} guess={guess} color={color} stepMs={stepMs} /> : null}
        </>
      ) : null}
    </View>
  );
}

const BUS = 32;

function MiniBus({ at, reach, guess, color, stepMs }: { at: number; reach: number; guess: boolean; color: string; stepMs?: number }) {
  const { position, stretch } = useBusGlide(at, reach, stepMs);
  const place = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value - BUS / 2 }],
    width: BUS + stretch.value,
  }));
  return (
    <Animated.View
      style={[
        { position: "absolute", left: 0, top: Y - BUS / 2, height: BUS, borderRadius: BUS / 2, borderWidth: 2, borderColor: WHITE, justifyContent: "center", paddingLeft: 4 },
        guess ? { backgroundColor: color, borderStyle: "dashed" } : { backgroundColor: WHITE },
        place,
      ]}
    >
      <View style={{ width: 20 }}>
        <Icon name="bus" size={20} color={guess ? WHITE : color} />
      </View>
    </Animated.View>
  );
}
