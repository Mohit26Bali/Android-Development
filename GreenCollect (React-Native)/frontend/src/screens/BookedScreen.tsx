import { View } from "react-native";

import { PickupScale } from "../components/bale/PickupScale";
import { Button } from "../components/common/Button";
import { Footer } from "../components/common/Footer";
import { Screen } from "../components/common/Screen";
import { Txt } from "../components/common/Txt";
import type { ScreenProps } from "../navigation/types";
import { useSession } from "../state/sessionStore";
import { space } from "../theme/tokens";
import { dateInText } from "../utils/date";

export function BookedScreen({ navigation, route }: ScreenProps<"Booked">) {
  const { reference, request: p } = route.params.booked;
  const guest = useSession((s) => !s.token);
  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={{ gap: space.s }}>
          <Txt variant="number" accessibilityRole="header">{p.onPickupDay ? "You have a place" : "Request sent"}</Txt>
          <Txt>{p.onPickupDay ? `The collector comes ${dateInText(p.preferredDate)}.` : `You asked for ${dateInText(p.preferredDate)}. A collector will confirm the date.`}</Txt>
        </View>
        <PickupScale pickup={p} />
        <View style={{ gap: space.xs }}>
          <Txt variant="label" tone="muted">Your reference</Txt>
          <Txt variant="number" selectable>{reference}</Txt>
          {guest ? <Txt tone="muted">Saved on this phone. Write it down to look up this pickup on another one.</Txt> : null}
        </View>
      </Screen>
      <Footer>
        <Button label="Done" onPress={() => navigation.popToTop()} />
        <Button kind="secondary" label="See this pickup" onPress={() => navigation.replace("PickupDetails", { id: p.id, reference })} />
      </Footer>
    </View>
  );
}
