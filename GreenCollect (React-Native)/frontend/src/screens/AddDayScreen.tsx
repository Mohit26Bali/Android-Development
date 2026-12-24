import { useState } from "react";
import { View } from "react-native";

import { Button } from "../components/common/Button";
import { ChoiceRow } from "../components/common/ChoiceRow";
import { FieldError } from "../components/common/Field";
import { IconButton } from "../components/common/IconButton";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { ErrorState, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { DateStrip } from "../components/pickup/DateStrip";
import { useCollectors, usePickupDays } from "../hooks/queries";
import { useChange } from "../hooks/useChange";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { addPickupDay } from "../services/society";
import { space } from "../theme/tokens";
import { addDays, dateInText, today } from "../utils/date";

export function AddDayScreen({ navigation }: ScreenProps<"AddDay">) {
  const collectors = useCollectors();
  const days = usePickupDays().data;
  const [date, setDate] = useState(addDays(today(), 1));
  const [collector, setCollector] = useState<number>();
  const [places, setPlaces] = useState(10);
  const save = useChange(addPickupDay, navigation.goBack);
  const collectorId = collector ?? collectors.data?.[0]?.id;
  const change = (by: number) => setPlaces((n) => Math.min(200, Math.max(1, n + by)));
  if (!collectors.data) return collectors.error ? <ErrorState message={messageOf(collectors.error)} onRetry={() => void collectors.refetch()} /> : <Screen><SkeletonRows /></Screen>;
  return (
    <Screen>
      <Section title="Date"><View style={{ paddingTop: space.s }}><DateStrip value={date} onChange={(d) => { setDate(d); save.reset(); }} days={days} /></View></Section>
      <Section title="Places">
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.l }}>
          <IconButton icon="minus" label="Fewer places" onPress={() => change(-1)} />
          <Txt variant="number" accessibilityLabel={`${places} places`} style={{ minWidth: 64, textAlign: "center" }}>{places}</Txt>
          <IconButton icon="plus" label="More places" onPress={() => change(1)} />
        </View>
      </Section>
      <Section title="Collector">
        {collectors.data.map((c) => <ChoiceRow key={c.id} title={c.name} selected={c.id === collectorId} onPress={() => setCollector(c.id)} />)}
      </Section>
      {save.error ? <FieldError>{messageOf(save.error)}</FieldError> : null}
      <Button label={`Add ${dateInText(date)}`} busy={save.isPending} disabled={collectorId === undefined} onPress={() => save.mutate({ date, collectorId: collectorId!, capacity: places })} />
    </Screen>
  );
}
