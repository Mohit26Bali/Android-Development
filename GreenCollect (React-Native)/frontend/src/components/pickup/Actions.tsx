import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { View } from "react-native";

import { useChange } from "../../hooks/useChange";
import type { Pickup } from "../../models/pickup";
import { messageOf } from "../../services/ApiError";
import { movePickup, type Move } from "../../services/pickups";
import { useWeighQueue } from "../../state/weighStore";
import { space } from "../../theme/tokens";
import { dateInText, today } from "../../utils/date";
import { Button } from "../common/Button";
import { FieldError } from "../common/Field";
import { Txt } from "../common/Txt";
import { Section } from "../common/Section";
import { DateStrip } from "./DateStrip";

/** The buttons for what this person may do now. Which ones, is decided by the server (nextStatuses). */
export function Actions({ pickup: p, reference }: { pickup: Pickup; reference: string | undefined }) {
  const navigation = useNavigation();
  const [date, setDate] = useState(p.preferredDate < today() ? today() : p.preferredDate);
  const [sure, setSure] = useState<"cancel" | "unweighed" | null>(null);
  const move = useChange((m: Move) => movePickup(p.id, { ...m, reference }), () => setSure(null));
  const may = (status: Move["status"]) => p.nextStatuses.includes(status);
  const waiting = useWeighQueue((s) => s.queue.some((q) => q.pickupId === p.id && q.problem === null));
  if (waiting) return <Txt variant="strong">Weighed. Sent as soon as there is a connection.</Txt>;
  if (p.nextStatuses.length === 0) return null;

  if (sure) {
    const cancel = sure === "cancel";
    return (
      <Section title={cancel ? "Cancel this pickup?" : "Collected without weights?"}>
        <View style={{ gap: space.s, paddingTop: space.s }}>
          {move.error ? <FieldError>{messageOf(move.error)}</FieldError> : null}
          <Button label={cancel ? "Yes, cancel it" : "Yes, it was not weighed"} busy={move.isPending} onPress={() => move.mutate({ status: cancel ? "CANCELLED" : "COLLECTED" })} />
          <Button kind="secondary" label="Go back" onPress={() => { setSure(null); move.reset(); }} />
        </View>
      </Section>
    );
  }
  return (
    <View style={{ gap: space.m }}>
      {may("SCHEDULED") ? (
        <Section title={p.details ? "Confirm the date" : "Take this pickup"}>
          <View style={{ gap: space.m, paddingTop: space.s }}>
            <DateStrip value={date} onChange={setDate} />
            <Button icon="calendar-check" label={`Confirm for ${dateInText(date)}`} busy={move.isPending} onPress={() => move.mutate({ status: "SCHEDULED", date })} />
          </View>
        </Section>
      ) : null}
      {move.error ? <FieldError>{messageOf(move.error)}</FieldError> : null}
      {may("COLLECTED") ? (
        <>
          <Button icon="scale" label="Weigh and collect" onPress={() => navigation.navigate("WeighIn", { id: p.id })} />
          <Button kind="secondary" icon="calendar-refresh" label="Could not collect it" onPress={() => navigation.navigate("Missed", { id: p.id, scheduled: p.scheduledDate! })} />
          <Button kind="secondary" label="Collected, but not weighed" onPress={() => setSure("unweighed")} />
        </>
      ) : null}
      {may("CANCELLED") ? <Button kind="secondary" icon="close" label="Cancel this pickup" onPress={() => setSure("cancel")} /> : null}
    </View>
  );
}
