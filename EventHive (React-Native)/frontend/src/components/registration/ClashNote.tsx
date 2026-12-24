import { View } from "react-native";

import { useMyRegistrations } from "../../hooks/queries";
import type { EventInfo } from "../../models/event";
import { space } from "../../theme/tokens";
import { hours } from "../../utils/date";
import { clash } from "../../utils/words";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";

/** Only appears when this person has something else at the same time. It warns, it does not forbid. */
export function ClashNote({ event }: { event: EventInfo }) {
  const other = clash(event, useMyRegistrations().data);
  if (!other) return null;
  return (
    <View style={{ flexDirection: "row", gap: space.m }} accessible accessibilityRole="alert">
      <Icon name="calendar-alert" tone="ageing" />
      <Txt style={{ flex: 1 }} tone="ageing">You are already down for {other.title} at that time: {hours(other.startTime, other.endTime)}.</Txt>
    </View>
  );
}
