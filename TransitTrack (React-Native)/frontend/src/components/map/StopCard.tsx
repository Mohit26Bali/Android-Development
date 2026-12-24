import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useStopArrivals } from "../../hooks/queries";
import type { MapStop } from "../../models/map";
import { messageOf } from "../../services/ApiError";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { ArrivalTime } from "../arrival/ArrivalTime";
import { arrivalSpoken } from "../arrival/arrivalText";
import { IconButton } from "../common/IconButton";
import { Press } from "../common/Press";
import { RouteBadge } from "../common/RouteBadge";
import { Skeleton } from "../common/States";
import { Txt } from "../common/Txt";

/** The next buses at the stop that was tapped. */
export function StopCard({ stop, onClose }: { stop: MapStop; onClose: () => void }) {
  const s = useStyles();
  const navigation = useNavigation();
  const { data, error, isError } = useStopArrivals(stop.id);
  return (
    <Animated.View key={stop.id} entering={FadeInDown.duration(200)} style={s.card}>
      <View style={s.head}>
        <View style={s.fill}>
          <Txt variant="title" numberOfLines={1}>{stop.name}</Txt>
          <Txt variant="small" tone="muted">{stop.area}</Txt>
        </View>
        <IconButton icon="close" label="Close" onPress={onClose} />
      </View>
      {isError ? (
        <Txt tone="alert">{messageOf(error)}</Txt>
      ) : !data ? (
        <Skeleton height={56} />
      ) : (
        data.map((x) => (
          <Press key={x.routeId} style={s.row} accessibilityLabel={`Route ${x.routeNumber} to ${x.destination}, ${arrivalSpoken(x.arrival)}`} onPress={() => navigation.navigate("RouteDetails", { routeId: x.routeId })}>
            <RouteBadge number={x.routeNumber} color={x.color} />
            <Txt variant="strong" numberOfLines={1} style={s.fill}>{x.destination}</Txt>
            <ArrivalTime arrival={x.arrival} />
          </Press>
        ))
      )}
    </Animated.View>
  );
}

const useStyles = createStyles((c) => ({
  card: { backgroundColor: c.background, borderRadius: radius.card, padding: space.l, gap: space.xs, elevation: 6, shadowColor: "#000000", shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  head: { flexDirection: "row", alignItems: "center" },
  fill: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.s, borderTopWidth: 1, borderTopColor: c.border },
}));
