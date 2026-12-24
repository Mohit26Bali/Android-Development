import { DarkTheme, DefaultTheme, NavigationContainer, useNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator, type NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";

import { IconButton } from "../components/common/IconButton";
import { AccountScreen } from "../screens/AccountScreen";
import { AddDayScreen } from "../screens/AddDayScreen";
import { BookedScreen } from "../screens/BookedScreen";
import { BookScreen } from "../screens/BookScreen";
import { FindBookingScreen } from "../screens/FindBookingScreen";
import { MissedScreen } from "../screens/MissedScreen";
import { PickupDetailsScreen } from "../screens/PickupDetailsScreen";
import { RoundMapScreen } from "../screens/RoundMapScreen";
import { ConnectionScreen } from "../screens/ConnectionScreen";
import { SignInScreen } from "../screens/SignInScreen";
import { SignUpScreen } from "../screens/SignUpScreen";
import { WeighInScreen } from "../screens/WeighInScreen";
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
        <Stack.Screen name="PickupDetails" component={PickupDetailsScreen} options={{ title: "Pickup" }} />
        <Stack.Screen name="RoundMap" component={RoundMapScreen} options={{ title: "Stops left today" }} />
        <Stack.Screen name="Account" component={AccountScreen} options={{ title: "Account" }} />
        <Stack.Screen name="Book" component={BookScreen} options={modal("Book a pickup")} />
        <Stack.Screen name="Booked" component={BookedScreen} options={{ title: "", presentation: "modal", headerBackVisible: false }} />
        <Stack.Screen name="FindBooking" component={FindBookingScreen} options={modal("Find a booking")} />
        <Stack.Screen name="WeighIn" component={WeighInScreen} options={modal("Weigh")} />
        <Stack.Screen name="Missed" component={MissedScreen} options={modal("Could not collect")} />
        <Stack.Screen name="AddDay" component={AddDayScreen} options={modal("Add a pickup day")} />
        <Stack.Screen name="SignIn" component={SignInScreen} options={modal("")} />
        <Stack.Screen name="SignUp" component={SignUpScreen} options={modal("")} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
