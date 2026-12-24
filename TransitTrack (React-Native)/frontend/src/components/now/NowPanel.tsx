import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Arrival, RouteLive } from "../../models/live";
import type { Route, RouteStop } from "../../models/route";
import { certaintyColor } from "../../theme/color";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { whySentence } from "../arrival/arrivalText";
import { IconButton } from "../common/IconButton";
import { Press } from "../common/Press";
import { RouteBadge } from "../common/RouteBadge";
import { Txt } from "../common/Txt";
import { CrowdNow } from "../crowd/CrowdNow";
import { SimulatedTag } from "../demo/SimulatedTag";
import { busFor, stopsAway } from "../line/lineGeometry";
import { MiniLine } from "../line/MiniLine";
import { CertaintyPanel } from "../panel/CertaintyPanel";
import { CertaintyPill } from "../panel/CertaintyPill";
import { HeroTime } from "../panel/HeroTime";

interface Props {
  route: Route;
  stops: RouteStop[];
  stop: RouteStop;
  arrival: Arrival;
  live: RouteLive;
}

/** "Is my bus coming, and can I trust that?" answered in one look. */
export function NowPanel({ route, stops, stop, arrival, live }: Props) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const bus = busFor(live.vehicles, stop.metresFromStart);
  const away = arrival.confidence === "SCHEDULED" ? null : stopsAway(bus, stops, stop.stopId);
  return (
    <CertaintyPanel color={route.color} confidence={arrival.confidence} style={[s.panel, { paddingTop: insets.top + space.s }]}>
      <View style={s.top}>
        <RouteBadge number={route.routeNumber} color={route.color} inverted />
        <View style={s.names}>
          <Txt variant="heading" tone="onRoute" numberOfLines={1}>{stop.name}</Txt>
          <Txt variant="small" tone="onRouteMuted" numberOfLines={1}>towards {route.destination}</Txt>
        </View>
        <IconButton icon="account-circle-outline" label="Account and settings" tone="onRoute" onPress={() => navigation.navigate("Account")} />
      </View>

      <HeroTime arrival={arrival} />
      <View style={s.pills}>
        <CertaintyPill level={arrival.confidence} />
        {live.simulated ? <SimulatedTag onRoute /> : null}
      </View>
      <Txt tone="onRoute" accessibilityLiveRegion="polite">{whySentence(arrival, bus)}</Txt>
      {live.crowd ? <CrowdNow crowd={live.crowd} /> : null}

      <Press onPress={() => navigation.navigate("RouteDetails", { routeId: route.id })} accessibilityLabel="See the whole line" android_ripple={{ color: "#FFFFFF33" }} style={s.line}>
        <MiniLine stops={stops} vehicle={bus} myStopId={stop.stopId} color={certaintyColor(route.color, arrival.confidence)} />
        <View style={s.caption}>
          <Txt variant="label" tone="onRoute">{away === null ? "Your stop on the line" : away === 1 ? "Your stop is next" : `${away} stops away`}</Txt>
          <Txt variant="label" tone="onRoute">See the line</Txt>
        </View>
      </Press>
    </CertaintyPanel>
  );
}

const useStyles = createStyles(() => ({
  panel: { paddingHorizontal: space.screen, paddingBottom: space.l, gap: space.m, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  names: { flex: 1 },
  pills: { flexDirection: "row", alignItems: "center", gap: space.s },
  line: { marginTop: space.s, marginHorizontal: -space.s, paddingHorizontal: space.s, paddingVertical: space.s, borderRadius: 12, overflow: "hidden" },
  caption: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: space.s },
}));
