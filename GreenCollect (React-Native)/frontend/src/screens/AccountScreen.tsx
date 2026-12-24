import { View } from "react-native";

import { ServerAddress } from "../components/account/ServerAddress";
import { Button } from "../components/common/Button";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { Txt } from "../components/common/Txt";
import type { ScreenProps } from "../navigation/types";
import { stopRound } from "../services/roundSharer";
import { useSession } from "../state/sessionStore";
import { useWeighQueue } from "../state/weighStore";
import { space } from "../theme/tokens";

const roles = { RESIDENT: "Resident", COLLECTOR: "Collector", MANAGER: "Society manager" };

export function AccountScreen({ navigation }: ScreenProps<"Account">) {
  const { user, signOut } = useSession();
  const waiting = useWeighQueue((s) => s.queue.filter((q) => q.userId === user?.id).length);
  return (
    <Screen>
      <View>
        <Txt variant="number" accessibilityRole="header">{user ? user.name : "You are a guest"}</Txt>
        <Txt tone="muted">{user ? user.email : "You can book and follow pickups without an account."}</Txt>
        {user ? <Txt variant="strong" style={{ paddingTop: space.m }}>{[roles[user.role], user.home, user.society?.name].filter(Boolean).join(", ")}</Txt> : null}
      </View>
      <View style={{ gap: space.s }}>
        {user ? (
          <>
            {waiting > 0 ? <Txt tone="ageing">{waiting === 1 ? "1 weigh-in is" : `${waiting} weigh-ins are`} still only on this phone. Sent after you sign in again.</Txt> : null}
            <Button kind="secondary" icon="logout" label="Sign out" onPress={() => { stopRound(); signOut(); }} />
          </>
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
