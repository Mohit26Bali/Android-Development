import { useNavigation } from "@react-navigation/native";
import { useEffect } from "react";
import { View } from "react-native";

import { MiniBale } from "../components/bale/MiniBale";
import { Button } from "../components/common/Button";
import { Press } from "../components/common/Press";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { EmptyState, ErrorState, OfflineBanner, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { RoundSwitch } from "../components/live/RoundSwitch";
import { PickupRow } from "../components/pickup/PickupRow";
import { WaitingWeighIns } from "../components/weigh/WaitingWeighIns";
import { usePickups } from "../hooks/queries";
import { useOpenStops } from "../hooks/useOpenStops";
import type { Pickup } from "../models/pickup";
import { messageOf } from "../services/ApiError";
import { stopRound } from "../services/roundSharer";
import { useRound } from "../state/roundStore";
import { radius, space } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";
import { amountOf, kg, materialNames } from "../utils/amount";
import { shortDate, today } from "../utils/date";

/** The collector's day: what is left, then what is done. */
export function RoundScreen() {
  const navigation = useNavigation();
  const { data, left, error, refetch } = useOpenStops();
  const pickups = usePickups();
  const sharing = useRound((s) => s.key !== null);

  // Nobody is waiting any more, so nobody needs to see the collector
  const finished = left?.length === 0;
  useEffect(() => {
    if (finished && sharing) stopRound();
  }, [finished, sharing]);
  if (!data || !left) return error ? <ErrorState message={messageOf(error)} onRetry={() => void refetch()} /> : <Screen><SkeletonRows /></Screen>;

  const done = data.filter((p) => p.status === "COLLECTED");
  const weight = done.reduce((n, p) => n + (p.totalKg ?? 0), 0);
  const later = pickups.data?.filter((p) => p.status === "SCHEDULED" && p.scheduledDate! > today()).sort((a, b) => a.scheduledDate!.localeCompare(b.scheduledDate!)) ?? [];
  return (
    <Screen onRefresh={() => Promise.all([refetch(), pickups.refetch()])} bottomInset={false}>
      {error ? <OfflineBanner /> : null}
      <View>
        <Txt variant="number">{data.length === 0 ? "No stops today" : left.length === 0 ? "Round finished" : left.length === 1 ? "1 stop left" : `${left.length} stops left`}</Txt>
        <Txt tone="muted">{done.length === 0 ? shortDate(today()) : `${shortDate(today())}. ${done.length} collected, ${kg(weight)}`}</Txt>
      </View>
      <WaitingWeighIns />
      {left.length > 0 ? (
        <View style={{ gap: space.m }}>
          <RoundSwitch />
          <Button kind="secondary" icon="map-outline" label="Stops on the map" onPress={() => navigation.navigate("RoundMap")} />
        </View>
      ) : null}
      {data.length === 0 ? (
        <EmptyState icon="truck-check-outline" title="Nothing planned" text="Confirm requests to fill your round.">
          <Button label="See requests" onPress={() => navigation.navigate("Tabs", { screen: "Pickups", params: { status: "REQUESTED" } })} />
        </EmptyState>
      ) : null}
      {left.length > 0 ? <View style={{ gap: space.m }}>{left.map((p, i) => <Stop key={p.id} pickup={p} number={i + 1} />)}</View> : null}
      {done.length > 0 ? <Section title="Done today">{done.map((p) => <PickupRow key={p.id} pickup={p} showWho />)}</Section> : null}
      {later.length > 0 ? <Section title="Later">{later.map((p) => <PickupRow key={p.id} pickup={p} showWho />)}</Section> : null}
    </Screen>
  );
}

function Stop({ pickup: p, number }: { pickup: Pickup; number: number }) {
  const s = useStyles();
  const navigation = useNavigation();
  const late = p.scheduledDate! < today();
  return (
    <View style={s.stop}>
      <Press style={s.top} onPress={() => navigation.navigate("PickupDetails", { id: p.id })} accessibilityLabel={`${p.details?.address}. ${materialNames(p)}. Open`}>
        <MiniBale pickup={p} />
        <View style={s.text}>
          <Txt variant="heading">{number}. {p.details?.address}</Txt>
          <Txt variant="small" tone="muted">{materialNames(p)}, {amountOf(p)}</Txt>
          {late ? <Txt variant="label" tone="ageing">Left over from {shortDate(p.scheduledDate!)}</Txt> : null}
          {p.details?.instructions ? <Txt variant="small">{p.details.instructions}</Txt> : null}
        </View>
      </Press>
      <Button icon="scale" label="Weigh" onPress={() => navigation.navigate("WeighIn", { id: p.id })} />
    </View>
  );
}

const useStyles = createStyles((c) => ({
  stop: { backgroundColor: c.surface, borderRadius: radius.card, padding: space.l, gap: space.m },
  top: { flexDirection: "row", gap: space.m },
  text: { flex: 1, gap: 2 },
}));
