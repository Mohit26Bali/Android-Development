import { useState } from "react";
import { Pressable, View } from "react-native";

import { regionOf } from "../../utils/place";
import type { Place } from "../../models/live";
import { PinBadge, TruckBadge } from "./Badges";
import type { PlacesMapProps } from "./types";

/** react-native-maps does not run in a browser, so the web preview shows the same badges without a map behind them. */
export function PlacesMap({ pins, truck, truckLost = false, onPin, covered = 0 }: PlacesMapProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const places = [...pins.map((p) => p.place), ...(truck ? [truck] : [])];
  if (places.length === 0) return null;
  const r = regionOf(places);
  const at = (p: Place) => ({
    position: "absolute" as const,
    left: size.width * (0.5 + (p.longitude - r.longitude) / r.longitudeDelta) - 20,
    top: (size.height - covered) * (0.5 - (p.latitude - r.latitude) / r.latitudeDelta) - 20,
  });
  return (
    <View style={{ position: "absolute", inset: 0 }} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {pins.map((p) => (
        <Pressable key={p.key} style={at(p.place)} disabled={!onPin} onPress={() => onPin?.(p.key)} accessibilityLabel={`Stop ${p.label}`}>
          <PinBadge label={p.label} chosen={p.chosen ?? false} />
        </Pressable>
      ))}
      {truck ? <View style={at(truck)}><TruckBadge lost={truckLost} /></View> : null}
    </View>
  );
}
