import { View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import type { NetworkMapData } from "../../models/map";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { distanceText, FAR_AWAY, nearestStops, type Place } from "../../utils/nearby";
import { IconButton } from "../common/IconButton";
import { Press } from "../common/Press";
import { RouteBadge } from "../common/RouteBadge";
import { Txt } from "../common/Txt";

interface Props {
  data: NetworkMapData;
  me: Place;
  onStop: (id: number) => void;
  onClose: () => void;
}

/** The three stops closest to the rider. */
export function NearbyCard({ data, me, onStop, onClose }: Props) {
  const s = useStyles();
  const near = nearestStops(data.stops, me).slice(0, 3);
  const first = near[0];
  if (!first) return null;
  const far = first.metres > FAR_AWAY;
  return (
    <Animated.View entering={FadeInDown.duration(200)} style={s.card}>
      <View style={s.head}>
        <View style={s.fill}>
          <Txt variant="title">{far ? "No stops near you" : "Stops near you"}</Txt>
          <Txt variant="small" tone="muted">{far ? `The closest is ${first.stop.name}, ${distanceText(first.metres)} away` : "Distance in a straight line"}</Txt>
        </View>
        <IconButton icon="close" label="Close" onPress={onClose} />
      </View>
      {far ? null : near.map(({ stop, metres }) => (
        <Press key={stop.id} style={s.row} accessibilityLabel={`${stop.name}, ${distanceText(metres)} away. See its buses`} onPress={() => onStop(stop.id)}>
          <View style={s.fill}>
            <Txt variant="strong" numberOfLines={1}>{stop.name}</Txt>
            <Txt variant="small" tone="muted">{distanceText(metres)}</Txt>
          </View>
          {data.routes.filter((r) => stop.routeIds.includes(r.id)).map((r) => <RouteBadge key={r.id} number={r.routeNumber} color={r.color} />)}
        </Press>
      ))}
    </Animated.View>
  );
}

const useStyles = createStyles((c) => ({
  card: { backgroundColor: c.background, borderRadius: radius.card, padding: space.l, gap: space.xs, elevation: 6, shadowColor: "#000000", shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  head: { flexDirection: "row", alignItems: "center" },
  fill: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: 56, paddingVertical: space.s, borderTopWidth: 1, borderTopColor: c.border },
}));
