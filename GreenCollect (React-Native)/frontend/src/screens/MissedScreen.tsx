import { useState } from "react";
import { View } from "react-native";

import { Button } from "../components/common/Button";
import { Field, FieldError } from "../components/common/Field";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { DateStrip } from "../components/pickup/DateStrip";
import { useChange } from "../hooks/useChange";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { missPickup } from "../services/pickups";
import { space } from "../theme/tokens";
import { addDays, dateInText, today } from "../utils/date";

/** A pickup that did not happen gets a new date, and the resident sees why. */
export function MissedScreen({ navigation, route }: ScreenProps<"Missed">) {
  const { id, scheduled } = route.params;
  const from = addDays(scheduled > today() ? scheduled : today(), scheduled < today() ? 0 : 1);
  const [date, setDate] = useState(from);
  const [note, setNote] = useState("");
  const save = useChange(() => missPickup(id, date, note.trim() || undefined), navigation.goBack);
  return (
    <Screen>
      <Section title="New date">
        <View style={{ paddingTop: space.s }}><DateStrip from={from} value={date} onChange={setDate} /></View>
      </Section>
      <Field label="What happened? (optional)" value={note} onChangeText={setNote} maxLength={200} hint="The resident can read this." multiline />
      {save.error ? <FieldError>{messageOf(save.error)}</FieldError> : null}
      <Button label={`Move to ${dateInText(date)}`} busy={save.isPending} onPress={() => save.mutate(undefined)} />
    </Screen>
  );
}
