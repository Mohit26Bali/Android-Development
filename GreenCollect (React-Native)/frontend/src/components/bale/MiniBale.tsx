import { View } from "react-native";

import type { Pickup } from "../../models/pickup";
import { space } from "../../theme/tokens";
import { heightsOf, layersOf } from "./layers";
import { Stripes } from "./Stripes";

const SIZE = 48;

/** The same bale, small enough for a list. The text beside it names the materials. */
export function MiniBale({ pickup }: { pickup: Pickup }) {
  const layers = layersOf(pickup);
  const heights = heightsOf(layers, SIZE, 5);
  const off = pickup.status === "CANCELLED";
  return (
    <View style={{ width: SIZE, height: SIZE, gap: 2, marginRight: space.xs, justifyContent: "flex-end", opacity: off ? 0.35 : 1 }}>
      {layers.map((l, i) => (
        <View key={l.code} style={{ height: heights[i], backgroundColor: l.color, borderRadius: 2, overflow: "hidden" }}>
          {pickup.totalKg === null ? <Stripes color={l.color} size={8} /> : null}
        </View>
      ))}
    </View>
  );
}
