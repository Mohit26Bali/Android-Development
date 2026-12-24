import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "../components/common/Button";
import { EmptyState, ErrorState, Skeleton } from "../components/common/States";
import { Screen } from "../components/common/Screen";
import { Txt } from "../components/common/Txt";
import { PlacesMap } from "../components/map/PlacesMap";
import { useOpenStops } from "../hooks/useOpenStops";
import type { Pickup } from "../models/pickup";
import { messageOf } from "../services/ApiError";
import { useRound } from "../state/roundStore";
import { radius, space } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";
import { amountOf, materialNames } from "../utils/amount";
import { groupStops, openDirections } from "../utils/place";

/** Today's stops on the map, with the same numbers as in the list. */
export function RoundMapScreen() {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { left, error, refetch } = useOpenStops();
  const me = useRound((x) => x.me);
  const [chosen, setChosen] = useState<string>();
  const [covered, setCovered] = useState(0);
  if (!left) return error ? <ErrorState message={messageOf(error)} onRetry={() => void refetch()} /> : <Screen><Skeleton height={400} /></Screen>;

  const groups = groupStops(left);
  const now = groups.find((g) => g.key === chosen) ?? groups[0];
  if (!now) return <EmptyState icon="map-marker-off-outline" title="Nothing on the map" text={left.length === 0 ? "There are no stops left today." : "The stops you have left came without a location. Their addresses are in the list."} />;
  const missing = left.filter((p) => !p.details?.place).length;
  return (
    <View style={{ flex: 1 }}>
      <PlacesMap pins={groups.map((g) => ({ key: g.key, place: g.place, label: g.label, chosen: g === now }))} truck={me} onPin={setChosen} covered={covered} />
      <View style={[s.card, { bottom: insets.bottom + space.m, maxHeight: height * 0.5 }]} onLayout={(e: LayoutChangeEvent) => setCovered(e.nativeEvent.layout.height + space.m)}>
        <ScrollView contentContainerStyle={s.inside}>
          {now.stops.map((p) => <StopLine key={p.id} pickup={p} number={left.indexOf(p) + 1} />)}
          <Button icon="directions" label="Directions" onPress={() => openDirections(now.stops[0]!)} />
          {missing > 0 ? <Txt variant="small" tone="muted">{missing === 1 ? "1 stop has" : `${missing} stops have`} no location. See the list.</Txt> : null}
        </ScrollView>
      </View>
    </View>
  );
}

function StopLine({ pickup: p, number }: { pickup: Pickup; number: number }) {
  const s = useStyles();
  const navigation = useNavigation();
  return (
    <View style={s.line}>
      <View style={{ flex: 1 }}>
        <Txt variant="strong">{number}. {p.details?.address}</Txt>
        <Txt variant="small" tone="muted">{materialNames(p)}, {amountOf(p)}</Txt>
      </View>
      <Button kind="secondary" icon="scale" label="Weigh" onPress={() => navigation.navigate("WeighIn", { id: p.id })} />
    </View>
  );
}

const useStyles = createStyles((c) => ({
  card: { position: "absolute", left: space.m, right: space.m, backgroundColor: c.background, borderRadius: radius.card, elevation: 6, shadowColor: "#000000", shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  inside: { padding: space.l, gap: space.m },
  line: { flexDirection: "row", alignItems: "center", gap: space.m },
}));
