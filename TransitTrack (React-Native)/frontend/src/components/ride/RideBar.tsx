import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";

import { useRoute } from "../../hooks/queries";
import { stopSharing } from "../../services/rideSharer";
import { useRide } from "../../state/rideStore";
import { radius, space, TOUCH } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { rideSentence } from "./rideText";

/** Always in sight while a ride is shared, with a way to stop it at once. */
export function RideBar() {
  const s = useStyles();
  const navigation = useNavigation();
  const { ride, offline } = useRide();
  const route = useRoute(ride?.routeId).data;
  if (!ride || !route) return null;
  return (
    <View style={[s.bar, { backgroundColor: route.color }]}>
      <Press style={s.info} onPress={() => navigation.navigate("Ride", { routeId: ride.routeId })} accessibilityLabel={`Sharing route ${route.routeNumber}. ${rideSentence(ride, offline)}`} android_ripple={{ color: "#FFFFFF33" }}>
        <Icon name={ride.visible && !offline ? "broadcast" : "broadcast-off"} tone="onRoute" />
        <View style={s.text}>
          <Txt variant="label" tone="onRoute">Sharing {route.routeNumber}{ride.simulated ? " (simulated)" : ""}</Txt>
          <Txt variant="small" tone="onRouteMuted" numberOfLines={1}>{rideSentence(ride, offline)}</Txt>
        </View>
      </Press>
      <Press style={s.stop} onPress={stopSharing} accessibilityLabel="Stop sharing">
        <Txt variant="label" style={{ color: route.color }}>Stop</Txt>
      </Press>
    </View>
  );
}

const useStyles = createStyles(() => ({
  bar: { flexDirection: "row", alignItems: "center", paddingLeft: space.l, paddingRight: space.s, minHeight: 60 },
  info: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.m, minHeight: 60 },
  text: { flex: 1 },
  stop: { minHeight: TOUCH - 4, minWidth: 72, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF", borderRadius: radius.control, overflow: "hidden" },
}));
