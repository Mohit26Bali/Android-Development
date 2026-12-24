import { ScrollView, View } from "react-native";

import { CampusPhoto } from "../components/account/CampusPhoto";
import { Button } from "../components/common/Button";
import { Footer } from "../components/common/Footer";
import { IconButton } from "../components/common/IconButton";
import { Txt } from "../components/common/Txt";
import { Pegboard } from "../components/shape/Pegboard";
import { Shape, type ShapeState } from "../components/shape/Shape";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";
import { useColors } from "../theme/useTheme";
import type { CategoryCode } from "../models/item";

const examples: { category: CategoryCode; state: ShapeState; label: string }[] = [
  { category: "BOTTLE", state: "lost", label: "Lost" },
  { category: "HEADPHONES", state: "found", label: "Found" },
  { category: "KEYS", state: "returned", label: "Returned" },
];

/** The first screen for everybody who is not signed in. The three shapes explain the board. */
export function WelcomeScreen({ navigation }: ScreenProps<"Welcome">) {
  const colors = useColors();
  return (
    <View style={{ flex: 1 }}>
      <Pegboard />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <CampusPhoto action={<IconButton icon="cog-outline" label="Connection settings" tone="onPhoto" onPress={() => navigation.navigate("Connection")} />} />
        <View style={{ flexGrow: 1, justifyContent: "space-evenly", gap: space.l, padding: space.screen, paddingTop: space.m }}>
          {/* Its own background, so no holes show between the letters */}
          <View style={{ gap: space.s, backgroundColor: colors.background }}>
            <Txt variant="number" accessibilityRole="header">CampusConnect</Txt>
            <Txt>The campus lost and found. Report what you lost or found, and get your things back at the desk.</Txt>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            {examples.map(({ category, state, label }) => (
              <View key={category} style={{ alignItems: "center", gap: space.s }}>
                <Shape category={category} state={state} size={88} drop={state === "returned"} />
                <Txt variant="label">{label}</Txt>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      <Footer>
        <Button label="Sign in" onPress={() => navigation.navigate("SignIn")} />
        <Button kind="secondary" label="Create an account" onPress={() => navigation.navigate("SignUp")} />
      </Footer>
    </View>
  );
}
