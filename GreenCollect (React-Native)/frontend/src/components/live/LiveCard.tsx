import { View } from "react-native";

import { useLive } from "../../hooks/queries";
import type { Pickup } from "../../models/pickup";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";
import { PlacesMap } from "../map/PlacesMap";
import { liveDetail, liveTitle } from "./liveText";

/** Appears on the day of the pickup, while the collector is on the round. With the map on the pickup's own page. */
export function LiveCard({ pickup: p, map = false }: { pickup: Pickup; map?: boolean }) {
  const s = useStyles();
  const { data: live, isError } = useLive(p);
  if (!live || live.state === "OFF" || live.latitude === null || live.longitude === null) return null;
  const lost = live.state === "LOST" || isError; // without a connection of our own we cannot call it live either
  const home = p.details?.place;
  return (
    <View style={s.card}>
      {map ? (
        <View style={s.map} accessible accessibilityLabel="Map with your pickup and the collector">
          <PlacesMap pins={home ? [{ key: "home", place: home, label: "home" }] : []} truck={{ latitude: live.latitude, longitude: live.longitude }} truckLost={lost} />
        </View>
      ) : null}
      <View style={s.row} accessible accessibilityLiveRegion="polite">
        <Icon name={lost ? "truck-alert-outline" : "truck-fast-outline"} size={28} tone={lost ? "ageing" : "text"} />
        <View style={s.text}>
          <Txt variant="title">{isError ? "You are offline" : liveTitle(live)}</Txt>
          <Txt tone="muted">{isError ? "This is where the collector was last seen." : liveDetail(live, p.details?.collectorName ?? "The collector")}</Txt>
        </View>
      </View>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  card: { backgroundColor: c.surface, borderRadius: radius.card, overflow: "hidden" },
  map: { height: 240, backgroundColor: c.border },
  row: { flexDirection: "row", alignItems: "center", gap: space.m, padding: space.l },
  text: { flex: 1 },
}));
