import { View } from "react-native";

import { useChange } from "../../hooks/useChange";
import type { EventInfo } from "../../models/event";
import { messageOf } from "../../services/ApiError";
import { cancelRegistration } from "../../services/registrations";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { isOver, placeText } from "../../utils/words";
import { ConfirmButton } from "../common/ConfirmButton";
import { Txt } from "../common/Txt";

/** On the event's page: your reference, and giving the seat back. */
export function MySeat({ event: e }: { event: EventInfo }) {
  const s = useStyles();
  const cancel = useChange(cancelRegistration);
  if (!e.mine || e.status === "CANCELLED" || isOver(e)) return null; // there is no seat to speak of any more
  const { id, status, placeInLine, registrationReference } = e.mine;
  const waiting = status === "WAITING";
  return (
    <View style={{ gap: space.m }}>
      <View style={[s.card, waiting && s.waiting]} accessible>
        <Txt variant="label" tone={waiting ? "ageing" : "onYours"}>{waiting ? "You are on the waiting list" : "You have a seat"}</Txt>
        <Txt variant="title" tone={waiting ? "text" : "onYours"} selectable>{waiting ? placeText(placeInLine) : registrationReference}</Txt>
        <Txt variant="small" tone={waiting ? "muted" : "onYours"}>{waiting ? `You move up automatically. Reference ${registrationReference}` : "Say this reference at the door."}</Txt>
      </View>
      {e.registrationOpen ? (
        <ConfirmButton
          label={waiting ? "Leave the waiting list" : "Cancel my seat"}
          icon="close-circle-outline"
          question={waiting ? "You lose your place in line." : e.waiting > 0 ? "Somebody on the waiting list gets your seat at once." : "Somebody else can take your seat."}
          yes={waiting ? "Yes, leave the list" : "Yes, cancel my seat"}
          no={waiting ? "Stay on the list" : "Keep my seat"}
          busy={cancel.isPending}
          problem={cancel.error ? messageOf(cancel.error) : undefined}
          onConfirm={() => cancel.mutate(id)}
        />
      ) : null}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  card: { backgroundColor: c.yours, borderRadius: radius.card, padding: space.l, gap: space.xs },
  waiting: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.ageing },
}));
