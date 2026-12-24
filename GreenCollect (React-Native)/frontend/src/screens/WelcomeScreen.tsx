import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { BaleLayer } from "../components/bale/layers";
import { Scale } from "../components/bale/Scale";
import { Button } from "../components/common/Button";
import { Footer } from "../components/common/Footer";
import { IconButton } from "../components/common/IconButton";
import { Logo } from "../components/common/Logo";
import { Txt } from "../components/common/Txt";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";

const example: BaleLayer[] = [
  { code: "PAPER", name: "Paper", color: "#708CFF", amount: 4.2, value: "4.2" },
  { code: "CARDBOARD", name: "Cardboard", color: "#E8963D", amount: 3.1, value: "3.1" },
  { code: "GLASS", name: "Glass", color: "#1CCCB2", amount: 2.4, value: "2.4" },
];

/** The first screen for everybody who is not signed in. */
export function WelcomeScreen({ navigation }: ScreenProps<"Welcome">) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <View style={{ alignItems: "flex-end", paddingTop: insets.top, paddingHorizontal: space.s }}>
        <IconButton icon="cog-outline" label="Connection settings" onPress={() => navigation.navigate("Connection")} />
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", gap: space.xl, padding: space.screen }}>
        <Scale layers={example} weighed height={132} reading="9.7" unit="kg" caption="Example pickup" press />
        <View style={{ gap: space.s }}>
          <Logo size={72} />
          <Txt variant="number" accessibilityRole="header">GreenCollect</Txt>
          <Txt>Recycling pickups for your housing society. Book one, and see what was really collected.</Txt>
        </View>
      </ScrollView>
      <Footer>
        <Button label="Sign in" onPress={() => navigation.navigate("SignIn")} />
        <Button kind="secondary" label="Create an account" onPress={() => navigation.navigate("SignUp")} />
      </Footer>
    </View>
  );
}
