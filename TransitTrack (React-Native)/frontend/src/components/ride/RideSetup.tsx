import { useState } from "react";
import { View } from "react-native";

import { useStartRide } from "../../hooks/useStartRide";
import type { Route, RouteStop } from "../../models/route";
import { messageOf } from "../../services/ApiError";
import { useSettings } from "../../state/settingsStore";
import { space } from "../../theme/tokens";
import { ChoiceRow } from "../common/ChoiceRow";
import { FieldError } from "../common/Field";
import { Icon, type IconName } from "../common/Icon";
import { Screen } from "../common/Screen";
import { Section } from "../common/Section";
import { Txt } from "../common/Txt";
import { HoldButton } from "./HoldButton";

const facts: [IconName, string][] = [
  ["map-marker-path", "Others see where the bus is, never who is sharing or how many."],
  ["shield-lock-outline", "Your position is turned into a place on this route and then thrown away. If you are the only one sharing, the bus is where you are."],
  ["cellphone", "Keep the app open. Sharing pauses when the screen is off."],
  ["flag-checkered", "It stops by itself where you get off, or if you leave the route."],
];

/** Says plainly what will be shared before anything is. */
export function RideSetup({ route, stops }: { route: Route; stops: RouteStop[] }) {
  const demoTools = useSettings((x) => x.demoTools);
  const [untilStopId, setUntil] = useState(stops[stops.length - 1]!.stopId);
  const [pretend, setPretend] = useState(demoTools);
  const start = useStartRide(route.id);
  return (
    <>
      <Screen>
        <View style={{ gap: space.m, paddingTop: space.l }}>
          {facts.map(([icon, text]) => (
            <View key={icon} style={{ flexDirection: "row", gap: space.m }}>
              <Icon name={icon} />
              <Txt style={{ flex: 1 }}>{text}</Txt>
            </View>
          ))}
        </View>
        <Section title="Where do you get off?">
          {stops.slice(1).map((x) => (
            <ChoiceRow key={x.stopId} title={x.name} detail={x.area} selected={x.stopId === untilStopId} onPress={() => setUntil(x.stopId)} />
          ))}
        </Section>
        {demoTools ? (
          <Section title="Demo">
            <ChoiceRow title="Pretend ride" detail="Drives along the route by itself, marked Simulated" selected={pretend} onPress={() => setPretend(true)} />
            <ChoiceRow title="My real location" selected={!pretend} onPress={() => setPretend(false)} />
          </Section>
        ) : null}
      </Screen>
      <View style={{ padding: space.screen, gap: space.s }}>
        {start.error ? <FieldError>{messageOf(start.error)}</FieldError> : null}
        <HoldButton label="Hold to start sharing" busy={start.isPending} onDone={() => start.mutate({ untilStopId, pretend })} />
      </View>
    </>
  );
}
