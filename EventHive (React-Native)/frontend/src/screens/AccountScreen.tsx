import { View } from "react-native";

import { ServerAddress } from "../components/account/ServerAddress";
import { Button } from "../components/common/Button";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { Txt } from "../components/common/Txt";
import { useSession } from "../state/sessionStore";
import { space } from "../theme/tokens";

export function AccountScreen() {
  const { user, signOut } = useSession();
  return (
    <Screen>
      <View>
        <Txt variant="number" accessibilityRole="header">{user?.name}</Txt>
        <Txt tone="muted">{user?.email}</Txt>
        {user?.role === "ORGANISER" ? <Txt variant="strong" style={{ paddingTop: space.m }}>Organiser</Txt> : null}
      </View>
      <Button kind="secondary" icon="logout" label="Sign out" onPress={signOut} />
      <Section title="Connection"><ServerAddress /></Section>
    </Screen>
  );
}
