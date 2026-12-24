import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "../components/common/Button";
import { IconButton } from "../components/common/IconButton";
import { WelcomePanel } from "../components/welcome/WelcomePanel";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";

/** The first screen for everybody who is not signed in. */
export function WelcomeScreen({ navigation }: ScreenProps<"Welcome">) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <WelcomePanel title="Is your bus really coming?" action={<IconButton icon="cog-outline" label="Connection settings" tone="onRoute" onPress={() => navigation.navigate("Connection")} />} />
      </ScrollView>
      <View style={{ padding: space.screen, paddingBottom: space.l + insets.bottom, gap: space.s }}>
        <Button label="Sign in" onPress={() => navigation.navigate("SignIn")} />
        <Button kind="secondary" label="Create an account" onPress={() => navigation.navigate("SignUp")} />
      </View>
    </View>
  );
}
