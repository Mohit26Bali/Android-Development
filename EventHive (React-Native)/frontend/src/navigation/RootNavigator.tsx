import { DarkTheme, DefaultTheme, NavigationContainer, useNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator, type NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";

import { IconButton } from "../components/common/IconButton";
import { AccountScreen } from "../screens/AccountScreen";
import { ConnectionScreen } from "../screens/ConnectionScreen";
import { EventDetailsScreen } from "../screens/EventDetailsScreen";
import { EventFormScreen } from "../screens/EventFormScreen";
import { PeopleScreen } from "../screens/PeopleScreen";
import { RegisteredScreen } from "../screens/RegisteredScreen";
import { RegisterScreen } from "../screens/RegisterScreen";
import { SignInScreen } from "../screens/SignInScreen";
import { SignUpScreen } from "../screens/SignUpScreen";
import { WelcomeScreen } from "../screens/WelcomeScreen";
import { useSession } from "../state/sessionStore";
import { font } from "../theme/tokens";
import { useColors } from "../theme/useTheme";
import { Tabs } from "./Tabs";
import type { RootParams } from "./types";

const Stack = createNativeStackNavigator<RootParams>();

const modal = (title: string) => ({ navigation }: { navigation: { goBack: () => void } }): NativeStackNavigationOptions => ({
  title,
  presentation: "modal",
  headerLeft: () => <IconButton icon="close" label="Close" onPress={navigation.goBack} />,
});

/** The back button stands on the midnight panel. */
const onPanel: NativeStackNavigationOptions = { title: "", headerTransparent: true, headerTintColor: "#FFFFFF" };

export function RootNavigator() {
  const c = useColors();
  // Only somebody who is signed in skips the welcome screen. Read once: App waits for the saved sign-in before it shows this
  const [signedIn] = useState(() => !!useSession.getState().token);
  const navigation = useNavigationContainerRef<RootParams>();
  // Signed out, or the sign-in expired: nobody stays in the app without an account
  useEffect(
    () =>
      useSession.subscribe((now, before) => {
        if (before.token && !now.token && navigation.isReady()) navigation.resetRoot({ index: 0, routes: [{ name: "Welcome" }] });
      }),
    [navigation],
  );
  const base = useColorScheme() === "dark" ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: c.background, card: c.background, text: c.text, border: c.border, primary: c.action } };
  return (
    <NavigationContainer ref={navigation} theme={theme}>
      <Stack.Navigator initialRouteName={signedIn ? "Tabs" : "Welcome"} screenOptions={{ headerTitleStyle: { fontFamily: font.semibold, fontSize: 18 }, headerShadowVisible: false }}>
        <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Connection" component={ConnectionScreen} options={modal("Connection")} />
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="EventDetails" component={EventDetailsScreen} options={onPanel} />
        <Stack.Screen name="People" component={PeopleScreen} options={{ title: "Who is coming" }} />
        <Stack.Screen name="Account" component={AccountScreen} options={{ title: "Account" }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={modal("Your registration")} />
        <Stack.Screen name="Registered" component={RegisteredScreen} options={{ headerShown: false, presentation: "modal" }} />
        <Stack.Screen name="EventForm" component={EventFormScreen} options={(props) => modal(props.route.params?.event ? "Change event" : "New event")(props)} />
        <Stack.Screen name="SignIn" component={SignInScreen} options={modal("")} />
        <Stack.Screen name="SignUp" component={SignUpScreen} options={modal("")} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
