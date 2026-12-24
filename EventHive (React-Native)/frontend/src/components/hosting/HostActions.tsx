import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";

import { useChange } from "../../hooks/useChange";
import type { EventInfo } from "../../models/event";
import { messageOf } from "../../services/ApiError";
import { callOffEvent } from "../../services/events";
import { space } from "../../theme/tokens";
import { Button } from "../common/Button";
import { ConfirmButton } from "../common/ConfirmButton";

/** What the organiser can do with their own event. */
export function HostActions({ event: e }: { event: EventInfo }) {
  const navigation = useNavigation();
  const callOff = useChange(callOffEvent);
  const people = e.seatsTaken + e.waiting;
  return (
    <View style={{ gap: space.s }}>
      <Button icon="account-group-outline" label="See who is coming" onPress={() => navigation.navigate("People", { event: e })} />
      {e.registrationOpen ? (
        <>
          <Button kind="secondary" icon="pencil-outline" label="Change this event" onPress={() => navigation.navigate("EventForm", { event: e })} />
          <ConfirmButton
            label="Call off this event"
            icon="calendar-remove"
            question={`This cannot be undone.${people === 0 ? "" : people === 1 ? " One person will see it in their list." : ` ${people} people will see it in their list.`}`}
            yes="Yes, call it off"
            no="Keep the event"
            busy={callOff.isPending}
            problem={callOff.error ? messageOf(callOff.error) : undefined}
            onConfirm={() => callOff.mutate(e.id)}
          />
        </>
      ) : null}
    </View>
  );
}
