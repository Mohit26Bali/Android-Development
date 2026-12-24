import { ScrollView, View } from "react-native";

import { Comb } from "../components/comb/Comb";
import { Button } from "../components/common/Button";
import { Footer } from "../components/common/Footer";
import { IconButton } from "../components/common/IconButton";
import { Logo } from "../components/common/Logo";
import { Txt } from "../components/common/Txt";
import { Panel } from "../components/event/Panel";
import type { EventInfo } from "../models/event";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";

const example = { capacity: 40, seatsTaken: 27, mine: { status: "ACTIVE" } } as EventInfo;

/** The first screen for everybody who is not signed in. The honeycomb shows how the app talks about seats. */
export function WelcomeScreen({ navigation }: ScreenProps<"Welcome">) {
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <Panel>
          <View style={{ flexDirection: "row", alignItems: "center", gap: space.m }}>
            <Logo size={48} />
            <Txt variant="title" tone="onPanel" style={{ flex: 1 }}>EventHive</Txt>
            <IconButton icon="cog-outline" label="Connection settings" tone="onPanel" onPress={() => navigation.navigate("Connection")} />
          </View>
          <Txt variant="number" tone="onPanel" accessibilityRole="header">Every cell is a seat. One can be yours.</Txt>
          <Comb event={example} />
        </Panel>
        <View style={{ padding: space.screen, gap: space.s }}>
          <Txt variant="heading">Workshops, sport, music and meetups near you</Txt>
          <Txt tone="muted">See how many seats are left and take one. If an event is full, the waiting list moves you up automatically.</Txt>
        </View>
      </ScrollView>
      <Footer>
        <Button label="Sign in" onPress={() => navigation.navigate("SignIn")} />
        <Button kind="secondary" label="Create an account" onPress={() => navigation.navigate("SignUp")} />
      </Footer>
    </View>
  );
}
