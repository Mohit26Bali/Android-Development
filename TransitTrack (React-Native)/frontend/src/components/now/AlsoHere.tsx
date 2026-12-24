import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";

import { useStopArrivals } from "../../hooks/queries";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { arrivalSpoken } from "../arrival/arrivalText";
import { ArrivalTime } from "../arrival/ArrivalTime";
import { Press } from "../common/Press";
import { RouteBadge } from "../common/RouteBadge";
import { Section } from "../common/Section";
import { Txt } from "../common/Txt";

/** Other buses from the same stop. Extra information, so it simply disappears when it cannot be loaded. */
export function AlsoHere({ stopId, exceptRouteId }: { stopId: number; exceptRouteId: number }) {
  const s = useStyles();
  const navigation = useNavigation();
  const { data, isError } = useStopArrivals(stopId);
  const others = data?.filter((x) => x.routeId !== exceptRouteId) ?? [];
  if (isError || others.length === 0) return null;
  return (
    <Section title="Also from this stop">
      {others.map((x) => (
        <Press
          key={x.routeId}
          style={s.row}
          accessibilityLabel={`Route ${x.routeNumber} to ${x.destination}, ${arrivalSpoken(x.arrival)}${x.simulated ? ", simulated" : ""}`}
          onPress={() => navigation.navigate("RouteDetails", { routeId: x.routeId })}
        >
          <RouteBadge number={x.routeNumber} color={x.color} />
          <View style={s.text}>
            <Txt variant="strong" numberOfLines={1}>{x.destination}</Txt>
            {x.simulated ? <Txt variant="small" tone="muted">Simulated</Txt> : null}
          </View>
          <ArrivalTime arrival={x.arrival} />
        </Press>
      ))}
    </Section>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.m, borderBottomWidth: 1, borderBottomColor: c.border },
  text: { flex: 1 },
}));
