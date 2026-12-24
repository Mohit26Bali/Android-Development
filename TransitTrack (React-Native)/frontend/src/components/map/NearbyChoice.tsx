import { View } from "react-native";

import { useNearby } from "../../hooks/useNearby";
import { useNetworkMap } from "../../hooks/queries";
import type { Commute } from "../../state/commuteStore";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { boardingRoutes, distanceText, FAR_AWAY, nearestStops } from "../../utils/nearby";
import { Button } from "../common/Button";
import { Press } from "../common/Press";
import { RouteBadge } from "../common/RouteBadge";
import { Section } from "../common/Section";
import { Txt } from "../common/Txt";

/** Choose where you get on from the buses that stop closest to you. One tap finishes the job. */
export function NearbyChoice({ onChoose }: { onChoose: (commute: Commute) => void }) {
  const s = useStyles();
  const { data } = useNetworkMap();
  const { me, busy, problem, find } = useNearby();
  if (!data) return null;
  if (!me) {
    return (
      <View style={{ gap: space.s }}>
        <Button kind="secondary" icon="crosshairs-gps" label="Find stops near me" busy={busy} onPress={() => void find()} />
        {problem ? <Txt tone="alert" accessibilityLiveRegion="polite">{problem}</Txt> : null}
      </View>
    );
  }
  const near = nearestStops(data.stops, me);
  if (!near[0] || near[0].metres > FAR_AWAY) {
    return <Txt tone="muted">{near[0] ? `No stops near you. The closest is ${near[0].stop.name}, ${distanceText(near[0].metres)} away.` : "No stops yet."}</Txt>;
  }
  return (
    <Section title="Near you">
      {near.slice(0, 3).flatMap(({ stop, metres }) =>
        boardingRoutes(data, stop).map((r) => (
          <Press key={`${stop.id}-${r.id}`} style={s.row} accessibilityLabel={`${stop.name}, ${distanceText(metres)} away, route ${r.routeNumber} towards ${r.destination}`} onPress={() => onChoose({ routeId: r.id, stopId: stop.id })}>
            <RouteBadge number={r.routeNumber} color={r.color} />
            <View style={{ flex: 1 }}>
              <Txt variant="strong" numberOfLines={1}>{stop.name}</Txt>
              <Txt variant="small" tone="muted" numberOfLines={1}>towards {r.destination}</Txt>
            </View>
            <Txt variant="label">{distanceText(metres)}</Txt>
          </Press>
        )),
      )}
    </Section>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: 60, paddingVertical: space.s, borderBottomWidth: 1, borderBottomColor: c.border },
}));
