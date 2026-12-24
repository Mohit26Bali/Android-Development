import { View } from "react-native";

import type { Registration } from "../../models/registration";
import { space, type Colors } from "../../theme/tokens";
import { isOver, placeText } from "../../utils/words";
import { Icon, type IconName } from "../common/Icon";
import { Txt } from "../common/Txt";
import { EventRow } from "../event/EventRow";

function stateOf(r: Registration): { icon: IconName; tone: keyof Colors; text: string } {
  if (r.status === "CANCELLED") return { icon: "close-circle-outline", tone: "muted", text: "You cancelled" };
  if (r.event.status === "CANCELLED") return { icon: "calendar-remove", tone: "alert", text: "Called off by the organiser" };
  if (r.status === "WAITING") return { icon: "timer-sand", tone: "ageing", text: isOver(r.event) ? "No seat came free" : placeText(r.placeInLine) };
  if (isOver(r.event)) return { icon: "check", tone: "muted", text: "You had a seat" };
  return r.eventMoved ? { icon: "calendar-edit", tone: "ageing", text: "Time or place changed since you registered" } : { icon: "check-bold", tone: "text", text: "You have a seat" };
}

export function MyRow({ registration: r, onPress }: { registration: Registration; onPress: () => void }) {
  const { icon, tone, text } = stateOf(r);
  return (
    <EventRow event={r.event} onPress={onPress} says={`${text}. Reference ${r.registrationReference}`}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.s }}>
        <Icon name={icon} size={18} tone={tone} />
        <Txt variant="label" tone={tone} style={{ flex: 1 }}>{text}</Txt>
      </View>
      <Txt variant="small" tone="muted">{r.registrationReference}</Txt>
    </EventRow>
  );
}
