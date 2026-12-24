import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { View } from "react-native";

import { Button } from "../components/common/Button";
import { FieldError } from "../components/common/Field";
import { Footer } from "../components/common/Footer";
import { Screen } from "../components/common/Screen";
import { EmptyState, ErrorState, OfflineBanner, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { usePickupDays } from "../hooks/queries";
import { useChange } from "../hooks/useChange";
import type { PickupDay } from "../models/society";
import { messageOf } from "../services/ApiError";
import { confirmDay, removePickupDay } from "../services/society";
import { useRole } from "../state/sessionStore";
import { radius, space } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";
import { friendlyDate } from "../utils/date";

/** Coming pickup days. A manager plans them, a collector confirms who booked. */
export function DaysScreen() {
  const navigation = useNavigation();
  const manager = useRole() === "MANAGER";
  const { data, error, refetch } = usePickupDays();
  if (!data) return error ? <ErrorState message={messageOf(error)} onRetry={() => void refetch()} /> : <Screen><SkeletonRows /></Screen>;
  return (
    <View style={{ flex: 1 }}>
      <Screen onRefresh={refetch} bottomInset={false}>
        {error ? <OfflineBanner /> : null}
        {data.length === 0 ? <EmptyState icon="calendar-blank-outline" title="No pickup days" text={manager ? "Add one, and residents can book a place on it." : "A society's manager plans these."} /> : null}
        <View style={{ gap: space.xl }}>{data.map((d) => <DayRow key={d.id} day={d} manager={manager} />)}</View>
      </Screen>
      {manager ? <Footer inset={false}><Button icon="plus" label="Add a pickup day" onPress={() => navigation.navigate("AddDay")} /></Footer> : null}
    </View>
  );
}

function DayRow({ day: d, manager }: { day: PickupDay; manager: boolean }) {
  const s = useStyles();
  const [confirmed, setConfirmed] = useState<number | null>(null);
  const confirm = useChange(() => confirmDay(d.id), (r) => setConfirmed(r.confirmed));
  const remove = useChange(() => removePickupDay(d.id));
  const taken = d.capacity - d.placesLeft;
  const problem = confirm.error ?? remove.error;
  return (
    <View style={{ gap: space.s }}>
      <View style={s.head}>
        <Txt variant="title" style={{ flex: 1 }}>{friendlyDate(d.date)}</Txt>
        <Txt variant="strong">{d.placesLeft === 0 ? "Full" : `${taken} of ${d.capacity} booked`}</Txt>
      </View>
      <View style={s.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><View style={[s.fill, { flex: taken }]} /><View style={{ flex: d.placesLeft }} /></View>
      <Txt tone="muted">{manager ? `Collector: ${d.collectorName}` : d.societyName}</Txt>
      {problem ? <FieldError>{messageOf(problem)}</FieldError> : null}
      {confirmed !== null ? <Txt variant="strong">{confirmed === 0 ? "Everybody was already confirmed." : confirmed === 1 ? "1 pickup confirmed." : `${confirmed} pickups confirmed.`}</Txt> : null}
      {manager ? (
        taken === 0 ? <Button kind="secondary" label="Remove this day" busy={remove.isPending} onPress={() => remove.mutate(undefined)} /> : null
      ) : taken > 0 && confirmed === null ? (
        <Button kind="secondary" icon="calendar-check" label="Confirm everybody" busy={confirm.isPending} onPress={() => confirm.mutate(undefined)} />
      ) : null}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  head: { flexDirection: "row", alignItems: "baseline", gap: space.m },
  track: { flexDirection: "row", height: 10, borderRadius: radius.layer, backgroundColor: c.border, overflow: "hidden" },
  fill: { backgroundColor: c.action },
}));
