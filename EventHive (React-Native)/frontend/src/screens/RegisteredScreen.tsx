import { ScrollView, View } from "react-native";

import { YourCell } from "../components/comb/YourCell";
import { Button } from "../components/common/Button";
import { Fact } from "../components/common/Fact";
import { Footer } from "../components/common/Footer";
import { Txt } from "../components/common/Txt";
import { Panel } from "../components/event/Panel";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";
import { when } from "../utils/date";
import { placeText } from "../utils/words";

/** The confirmation: the seat drops into place, with the reference below it. */
export function RegisteredScreen({ navigation, route }: ScreenProps<"Registered">) {
  const { registration: r } = route.params;
  const waiting = r.status === "WAITING";
  return (
    <View style={{ flex: 1 }}>
      <ScrollView>
        <Panel headerRoom={space.xl}>
          <View style={{ alignItems: "center", gap: space.l }}>
            <YourCell waiting={waiting} />
            <Txt variant="number" tone="onPanel" accessibilityRole="header" style={{ textAlign: "center" }}>{waiting ? "You are on the waiting list" : "You have a seat"}</Txt>
            {waiting ? <Txt variant="strong" tone="onPanel">{placeText(r.placeInLine)}</Txt> : null}
            <View style={{ alignItems: "center" }}>
              <Txt variant="label" tone="onPanelMuted">Your reference</Txt>
              <Txt variant="number" tone={waiting ? "onPanel" : "yours"} selectable>{r.registrationReference}</Txt>
            </View>
          </View>
        </Panel>
        <View style={{ padding: space.screen, gap: space.s }}>
          <Txt variant="title">{r.event.title}</Txt>
          <View>
            <Fact icon="calendar-blank-outline" text={when(r.event)} />
            <Fact icon="map-marker-outline" text={r.event.venue} />
            <Fact icon="account-outline" text={`${r.participantName}, ${r.contact}`} />
          </View>
          <Txt tone="muted">{waiting ? "When a seat comes free, you get it automatically. Look at My events now and then." : "It is saved in My events. You can give the seat back there until the event starts."}</Txt>
        </View>
      </ScrollView>
      <Footer>
        <Button label="See my events" onPress={() => navigation.popTo("Tabs", { screen: "Mine" })} />
        <Button kind="secondary" label="Done" onPress={() => navigation.goBack()} />
      </Footer>
    </View>
  );
}
