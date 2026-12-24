import { View } from "react-native";

import { Button } from "../components/common/Button";
import { Footer } from "../components/common/Footer";
import { Reference } from "../components/common/Reference";
import { Screen } from "../components/common/Screen";
import { Txt } from "../components/common/Txt";
import { Matches } from "../components/item/Matches";
import { Panel } from "../components/shape/Panel";
import { Shape, stateOf } from "../components/shape/Shape";
import type { ScreenProps } from "../navigation/types";
import { useSession } from "../state/sessionStore";
import { space } from "../theme/tokens";

export function ReportedScreen({ navigation, route }: ScreenProps<"Reported">) {
  const { reported: { item, reference, message, matches }, photoFailed } = route.params;
  const guest = useSession((s) => !s.token);
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomInset={false}>
        <Panel><Shape category={item.category} state={stateOf(item)} size={150} drop={item.reportType === "FOUND"} /></Panel>
        <View style={{ gap: space.s }}>
          <Txt variant="number" accessibilityRole="header">On the board</Txt>
          <Txt>{message}</Txt>
          {photoFailed ? <Txt tone="alert">The photo did not get through. Open the post to send it again.</Txt> : null}
        </View>
        <Matches matches={matches} yours={item.reportType === "LOST"} title={item.reportType === "LOST" ? "Could this be yours?" : "Somebody is looking for this"} />
        <Reference value={reference} />
      </Screen>
      <Footer>
        <Button label="Done" onPress={() => navigation.popToTop()} />
        <Button kind="secondary" label="See the post" onPress={() => navigation.replace("ItemDetails", { id: item.id, reference: guest ? reference : undefined })} />
      </Footer>
    </View>
  );
}
