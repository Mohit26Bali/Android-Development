import { View } from "react-native";

import { ServerAddress } from "../components/account/ServerAddress";
import { Button } from "../components/common/Button";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { Txt } from "../components/common/Txt";
import type { ScreenProps } from "../navigation/types";
import { useSession } from "../state/sessionStore";
import { space } from "../theme/tokens";

export function AccountScreen({ navigation }: ScreenProps<"Account">) {
  const { user, signOut } = useSession();
  return (
    <Screen>
      <View>
        <Txt variant="number" accessibilityRole="header">{user ? user.name : "You are a guest"}</Txt>
        <Txt tone="muted">{user ? user.email : "You can report and claim things without an account. With one, you see them on every phone."}</Txt>
        {user?.role === "STAFF" ? <Txt variant="strong" style={{ paddingTop: space.m }}>Lost and found desk</Txt> : null}
      </View>
      <View style={{ gap: space.s }}>
        {user ? (
          <Button kind="secondary" icon="logout" label="Sign out" onPress={signOut} />
        ) : (
          <>
            <Button label="Sign in" onPress={() => navigation.navigate("SignIn")} />
            <Button kind="secondary" label="Create an account" onPress={() => navigation.navigate("SignUp")} />
          </>
        )}
      </View>
      <Section title="Connection"><ServerAddress /></Section>
    </Screen>
  );
}
