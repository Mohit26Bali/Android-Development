import { useEffect } from "react";
import { Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ServerAddress } from "../components/account/ServerAddress";
import { Button } from "../components/common/Button";
import { Icon } from "../components/common/Icon";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { Txt } from "../components/common/Txt";
import { CertaintyPanel } from "../components/panel/CertaintyPanel";
import type { ScreenProps } from "../navigation/types";
import { getMe } from "../services/account";
import { useSession } from "../state/sessionStore";
import { useSettings } from "../state/settingsStore";
import { space, TOUCH } from "../theme/tokens";
import { createStyles, useColors } from "../theme/useTheme";

const COLOR = "#0A6F7D";

export function AccountScreen({ navigation }: ScreenProps<"Account">) {
  const s = useStyles();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useSession();
  const { demoTools, set } = useSettings();

  // The number of shared rides may have changed since the last visit
  useEffect(() => {
    if (useSession.getState().token) getMe().then(useSession.getState().setUser).catch(() => {});
  }, []);

  const helped = user?.ridesHelped ?? 0;
  return (
    <View style={s.screen}>
      <CertaintyPanel color={COLOR} confidence={user ? "LIVE" : "SCHEDULED"} style={[s.panel, { paddingTop: insets.top + TOUCH + space.s }]}>
        <Txt variant="number" tone="onRoute" numberOfLines={1} accessibilityRole="header">{user ? user.name : "You are a guest"}</Txt>
        <Txt tone="onRouteMuted">{user ? user.email : "Buses, reports and alerts all work without an account."}</Txt>
        {user ? (
          <View style={s.fact}>
            <Icon name={user.role === "OPERATOR" ? "shield-account-outline" : "broadcast"} tone="onRoute" />
            <Txt variant="strong" tone="onRoute" style={s.fill}>
              {user.role === "OPERATOR"
                ? "Operator: you can change the status of reports"
                : helped === 0
                  ? "Share a ride to show others their bus"
                  : `You showed others their bus on ${helped === 1 ? "1 ride" : `${helped} rides`}`}
            </Txt>
          </View>
        ) : null}
      </CertaintyPanel>
      <Screen>
        {user ? (
          <View style={s.buttons}>
            <Button icon="clipboard-text-outline" label="My reports" onPress={() => navigation.navigate("MyReports")} />
            <Button kind="secondary" icon="logout" label="Sign out" onPress={signOut} />
          </View>
        ) : (
          <View style={s.buttons}>
            <Button label="Sign in" onPress={() => navigation.navigate("SignIn")} />
            <Button kind="secondary" label="Create an account" onPress={() => navigation.navigate("SignUp")} />
          </View>
        )}
        <Section title="Demo">
          <View style={s.toggle}>
            <View style={s.fill}>
              <Txt variant="strong">Bus simulator</Txt>
              <Txt variant="small" tone="muted">Adds a pretend bus to every route, and a pretend ride when you share. Always marked Simulated.</Txt>
            </View>
            <Switch value={demoTools} onValueChange={(v) => set({ demoTools: v })} accessibilityLabel="Bus simulator" trackColor={{ true: c.live, false: c.border }} thumbColor={c.surface} />
          </View>
        </Section>
        <Section title="Connection">
          <ServerAddress />
        </Section>
      </Screen>
    </View>
  );
}

const useStyles = createStyles(() => ({
  screen: { flex: 1 },
  fill: { flex: 1 },
  panel: { paddingHorizontal: space.screen, paddingBottom: space.xl, gap: space.xs, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  fact: { flexDirection: "row", alignItems: "center", gap: space.s, paddingTop: space.m },
  buttons: { gap: space.s, paddingTop: space.l },
  toggle: { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: TOUCH, paddingVertical: space.s },
}));
