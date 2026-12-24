import { useNavigation } from "@react-navigation/native";
import { ScrollView, View } from "react-native";

import { Button } from "../components/common/Button";
import { IconButton } from "../components/common/IconButton";
import { Txt } from "../components/common/Txt";
import { WelcomePanel } from "../components/welcome/WelcomePanel";
import { space } from "../theme/tokens";

/** Shown on Now until a stop is chosen. */
export function WelcomeView() {
  const navigation = useNavigation();
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <WelcomePanel title="Which stop is yours?" action={<IconButton icon="account-circle-outline" label="Account and settings" tone="onRoute" onPress={() => navigation.navigate("Account")} />} />
      <View style={{ padding: space.screen, gap: space.l }}>
        <Txt>This app tells you when your bus comes, and how sure it is. The stronger the colour, the more we know.</Txt>
        <Button label="Choose my stop" icon="bus-stop" onPress={() => navigation.navigate("PickCommute")} />
      </View>
    </ScrollView>
  );
}
