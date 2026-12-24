import { View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useRouteStops } from "../../hooks/queries";
import type { Route } from "../../models/route";
import { radius, space, light } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { MiniLine } from "../line/MiniLine";
import { Icon } from "./Icon";
import { Press } from "./Press";
import { Txt } from "./Txt";

interface Props {
  route: Route;
  index: number;
  myStopId?: number;
  onPress: () => void;
}

/** A route in its own colour, with its real stops drawn on it. */
export function RouteCard({ route, index, myStopId, onPress }: Props) {
  const s = useStyles();
  const stops = useRouteStops(route.id).data;
  const alerts = route.currentAlerts === 1 ? "1 alert" : `${route.currentAlerts} alerts`;
  return (
    // Only the first screenful arrives one after another
    <Animated.View entering={index < 6 ? FadeInDown.delay(index * 45).duration(260) : undefined}>
      <Press
        onPress={onPress}
        android_ripple={{ color: "#FFFFFF33" }}
        accessibilityLabel={`Route ${route.routeNumber}, ${route.origin} to ${route.destination}, ${route.serviceLabel}, ${route.stopCount} stops${route.currentAlerts ? `, ${alerts} now` : ""}`}
        style={[s.card, { backgroundColor: route.color }]}
      >
        <View style={s.top}>
          <Txt variant="number" tone="onRoute" maxFontSizeMultiplier={1.2}>{route.routeNumber}</Txt>
          <View style={s.names}>
            <Txt variant="heading" tone="onRoute" numberOfLines={1}>{route.destination}</Txt>
            <Txt variant="small" tone="onRouteMuted" numberOfLines={1}>from {route.origin}</Txt>
          </View>
          {route.currentAlerts > 0 ? (
            <View style={s.alert}>
              <Icon name="alert-circle" size={16} color={light.alert} />
              <Txt variant="label" style={s.alertText}>{alerts}</Txt>
            </View>
          ) : null}
        </View>
        {stops ? <MiniLine stops={stops} myStopId={myStopId} color={route.color} /> : <View style={s.linePlace} />}
        <Txt variant="small" tone="onRoute">{route.serviceLabel}, {route.stopCount} stops{myStopId ? ", stops at yours" : ""}</Txt>
      </Press>
    </Animated.View>
  );
}

const useStyles = createStyles(() => ({
  card: { borderRadius: radius.card, padding: space.l, gap: space.s, overflow: "hidden" },
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  names: { flex: 1 },
  linePlace: { height: 40 },
  alert: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: space.s, paddingVertical: 4 },
  alertText: { color: light.alert },
}));
