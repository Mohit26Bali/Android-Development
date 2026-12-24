import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, useColorScheme } from "react-native";
import MapView, { Marker } from "react-native-maps";

import type { Place } from "../../models/live";
import { regionOf } from "../../utils/place";
import { PinBadge, TruckBadge } from "./Badges";
import type { PlacesMapProps } from "./types";

/** Stops and the collector on a real map. In Expo Go this needs no key; a store build needs a Google Maps key. */
export function PlacesMap({ pins, truck, truckLost = false, onPin, covered = 0 }: PlacesMapProps) {
  const map = useRef<MapView>(null);
  const dark = useColorScheme() === "dark";
  const places = [...pins.map((p) => p.place), ...(truck ? [truck] : [])];
  // The round's map moves only when the stops change, so it does not slip away under a finger.
  // The resident's small map follows the truck.
  const frame = JSON.stringify(onPin ? [pins.map((p) => p.key).sort(), truck !== null] : places);
  useEffect(() => {
    if (places.length > 0) map.current?.animateToRegion(regionOf(places), 450);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame]);
  if (places.length === 0) return null;
  const still = !onPin;
  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      initialRegion={regionOf(places)}
      mapPadding={{ top: 0, left: 0, right: 0, bottom: covered }}
      userInterfaceStyle={dark ? "dark" : "light"}
      toolbarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      scrollEnabled={!still}
      zoomEnabled={!still}
    >
      {pins.map((p) => (
        <Badge key={`${p.key}-${p.label}-${p.chosen}-${dark}`} at={p.place} z={p.chosen ? 2 : 1} title={p.label === "home" ? "Your pickup" : `Stop ${p.label}`} onPress={onPin && (() => onPin(p.key))}>
          <PinBadge label={p.label} chosen={p.chosen ?? false} />
        </Badge>
      ))}
      {truck ? (
        <Badge key={`truck-${truckLost}-${dark}`} at={truck} z={3} title="Collector">
          <TruckBadge lost={truckLost} />
        </Badge>
      ) : null}
    </MapView>
  );
}

/** Android turns a marker into a picture. It gets a moment to draw first; after that, watching it would only cost battery. */
function Badge({ at, z, title, onPress, children }: { at: Place; z: number; title: string; onPress?: () => void; children: ReactNode }) {
  const [drawing, setDrawing] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setDrawing(false), 1000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Marker coordinate={at} anchor={{ x: 0.5, y: 0.5 }} zIndex={z} title={title} tracksViewChanges={drawing} onPress={onPress}>
      {children}
    </Marker>
  );
}
