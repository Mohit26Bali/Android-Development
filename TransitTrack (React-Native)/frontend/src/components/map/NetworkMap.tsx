import { useEffect, useRef } from "react";
import { StyleSheet, useColorScheme, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

import { lineColor } from "../../theme/color";
import { useColors } from "../../theme/useTheme";
import { pathBetween, pointAt } from "../../utils/path";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";
import { placesAround, regionOf, type NetworkMapProps } from "./types";

const place = ([latitude, longitude]: [number, number] | readonly number[]) => ({ latitude: latitude!, longitude: longitude! });

/** The network on a real map. In Expo Go this needs no key; a store build needs a Google Maps key. */
export function NetworkMap({ data, buses, routeId, stopId, onStop, me }: NetworkMapProps) {
  const map = useRef<MapView>(null);
  const colors = useColors();
  const dark = useColorScheme() === "dark";
  const all = data.routes.flatMap((r) => r.path.map((p): [number, number] => [p[0], p[1]]));

  // Move to the rider, to the chosen route, or back to the whole network
  useEffect(() => {
    const chosen = data.routes.find((r) => r.id === routeId);
    const around = !chosen && me ? placesAround(data, me) : undefined;
    const places = chosen ? chosen.path.map((p): [number, number] => [p[0], p[1]]) : (around ?? all);
    const region = regionOf(places);
    if (around) {
      // The card covers the lower half, so the places go in the upper half
      region.latitudeDelta *= 2;
      region.latitude -= region.latitudeDelta * 0.2;
    }
    map.current?.animateToRegion(region, 450);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeId, data, me]);

  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      initialRegion={regionOf(all)}
      userInterfaceStyle={dark ? "dark" : "light"}
      showsUserLocation={me !== undefined}
      showsMyLocationButton={false}
      toolbarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      onPress={() => onStop(undefined)}
    >
      {/* The chosen route is drawn last, so it lies on top */}
      {[...data.routes].sort((a, b) => Number(a.id === routeId) - Number(b.id === routeId)).map((r) => {
        const back = routeId !== undefined && r.id !== routeId;
        return (
          <Polyline key={`${r.id}-${back}-${dark}`} coordinates={r.path.map(place)} strokeColor={lineColor(r.color, dark) + (back ? "40" : "")} strokeWidth={back ? 4 : 6} zIndex={back ? 1 : 2} />
        );
      })}
      {data.stops.filter((x) => routeId === undefined || x.routeIds.includes(routeId)).map((x) => {
        const chosen = x.id === stopId;
        return (
          <Marker
            key={`${x.id}-${chosen}-${dark}`}
            coordinate={x}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
            zIndex={chosen ? 5 : 3}
            title={x.name}
            onPress={(e) => {
              e.stopPropagation();
              onStop(x.id);
            }}
          >
            {/* The padding makes the small dot easy to hit */}
            <View style={{ padding: 10 }}>
              <View style={{ width: chosen ? 22 : 14, height: chosen ? 22 : 14, borderRadius: 11, borderWidth: chosen ? 6 : 3, borderColor: colors.text, backgroundColor: colors.surface }} />
            </View>
          </Marker>
        );
      })}
      {buses.filter((b) => routeId === undefined || b.routeId === routeId).flatMap((b) => {
        const route = data.routes.find((r) => r.id === b.routeId);
        if (!route) return [];
        return b.vehicles.flatMap((v, i) => {
          const live = v.confidence === "LIVE";
          const color = live ? route.color : v.confidence === "AGEING" ? colors.ageing : colors.muted;
          return [
            // The stretch of road where the bus could be by now
            v.reachMetres > v.metres ? (
              <Polyline key={`reach-${b.routeId}-${i}`} coordinates={pathBetween(route.path, v.metres, v.reachMetres).map(place)} strokeColor={color} strokeWidth={16} lineCap="round" zIndex={4} />
            ) : null,
            <Marker key={`bus-${b.routeId}-${i}-${v.confidence}`} coordinate={place(pointAt(route.path, v.metres))} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} zIndex={6}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: color, borderColor: "#FFFFFF", borderWidth: 2, borderRadius: 18, paddingHorizontal: 8, height: 36 }}>
                <Icon name="bus" size={18} color={live ? "#FFFFFF" : colors.background} />
                <Txt variant="label" style={{ color: live ? "#FFFFFF" : colors.background }} allowFontScaling={false}>{route.routeNumber}</Txt>
              </View>
            </Marker>,
          ];
        });
      })}
    </MapView>
  );
}
