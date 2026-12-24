import { View } from "react-native";

import { Button } from "../components/common/Button";
import { Footer } from "../components/common/Footer";
import { Reference } from "../components/common/Reference";
import { Screen } from "../components/common/Screen";
import { Txt } from "../components/common/Txt";
import { Panel } from "../components/shape/Panel";
import { Shape, stateOf } from "../components/shape/Shape";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";

export function ClaimedScreen({ navigation, route }: ScreenProps<"Claimed">) {
  const { claim, message, reference } = route.params.claimed;
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomInset={false}>
        <Panel><Shape category={claim.item.category} state={stateOf(claim.item)} size={150} /></Panel>
        <View style={{ gap: space.s }}>
          <Txt variant="number" accessibilityRole="header">With the desk</Txt>
          <Txt>{message}</Txt>
          <Txt>If they agree, you get a pickup code under Mine.</Txt>
        </View>
        <Reference value={reference} />
      </Screen>
      <Footer><Button label="Go to Mine" onPress={() => navigation.popTo("Tabs", { screen: "Mine" })} /></Footer>
    </View>
  );
}
