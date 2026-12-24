import { useEffect, useState } from "react";
import { View } from "react-native";

import type { Vehicle } from "../../models/live";
import { certaintyColor } from "../../theme/color";
import { space } from "../../theme/tokens";
import { Bump } from "../common/Bump";
import { Txt } from "../common/Txt";
import { MiniLine } from "../line/MiniLine";
import { CertaintyPill } from "../panel/CertaintyPill";

const STEP_MS = 2600;
const stops = [0, 1, 2, 3, 4].map((i) => ({ stopId: i, metresFromStart: i * 1000 }));

const bus = (metres: number, reachMetres: number, confidence: Vehicle["confidence"]): Vehicle => ({ metres, reachMetres, confidence, secondsSinceSeen: 0, lateMinutes: 0, simulated: true });

// The whole idea of the app in four pictures
const scenes = [
  { vehicle: bus(500, 500, "LIVE"), time: "8", unit: "min", text: "We can see the bus, so you get one number." },
  { vehicle: bus(1100, 1100, "LIVE"), time: "6", unit: "min", text: "We can see the bus, so you get one number." },
  { vehicle: bus(1100, 1900, "AGEING"), time: "4–6", unit: "min", text: "Its signal is lost. It is somewhere in here, so you get a range." },
  { vehicle: bus(1100, 2500, "ESTIMATED"), time: "~3", unit: "min", text: "Not seen for a while. We say that it is a guess." },
];

/** Shows what the levels mean by playing them, instead of explaining them in slides. */
export function useExample() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setI((n) => (n + 1) % scenes.length), STEP_MS);
    return () => clearInterval(timer);
  }, []);
  return scenes[i]!;
}

export function ExampleLine({ scene, color }: { scene: ReturnType<typeof useExample>; color: string }) {
  const level = scene.vehicle.confidence;
  return (
    <View style={{ gap: space.m }}>
      <Bump on={scene.time} style={{ flexDirection: "row", alignItems: "baseline", gap: space.s }}>
        <Txt variant="hero" tone="onRoute" maxFontSizeMultiplier={1.1}>{scene.time}</Txt>
        <Txt variant="title" tone="onRoute">{scene.unit}</Txt>
      </Bump>
      <CertaintyPill level={level} />
      <MiniLine stops={stops} vehicle={scene.vehicle} myStopId={4} color={certaintyColor(color, level)} stepMs={STEP_MS * 0.7} />
      <Txt tone="onRoute" style={{ minHeight: 46 }}>{scene.text}</Txt>
    </View>
  );
}
