import { DarkTheme, DefaultTheme, NavigationContainer, useNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator, type NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";

import { IconButton } from "../components/common/IconButton";
import { AccountScreen } from "../screens/AccountScreen";
import { ConnectionScreen } from "../screens/ConnectionScreen";
import { ClaimedScreen } from "../screens/ClaimedScreen";
import { ClaimScreen } from "../screens/ClaimScreen";
import { FindReferenceScreen } from "../screens/FindReferenceScreen";
import { HandOverScreen } from "../screens/HandOverScreen";
import { ItemDetailsScreen } from "../screens/ItemDetailsScreen";
import { ReportedScreen } from "../screens/ReportedScreen";
import { ReportScreen } from "../screens/ReportScreen";
import { ReviewScreen } from "../screens/ReviewScreen";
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
        <Stack.Screen name="ItemDetails" component={ItemDetailsScreen} options={{ title: "" }} />
        <Stack.Screen name="Review" component={ReviewScreen} options={{ title: "Claims" }} />
        <Stack.Screen name="Account" component={AccountScreen} options={{ title: "Account" }} />
        <Stack.Screen name="Report" component={ReportScreen} options={modal("Report something")} />
        <Stack.Screen name="Reported" component={ReportedScreen} options={{ title: "", presentation: "modal", headerBackVisible: false }} />
        <Stack.Screen name="Claim" component={ClaimScreen} options={modal("Claim it")} />
        <Stack.Screen name="Claimed" component={ClaimedScreen} options={{ title: "", presentation: "modal", headerBackVisible: false }} />
        <Stack.Screen name="FindReference" component={FindReferenceScreen} options={modal("Find with a reference")} />
        <Stack.Screen name="HandOver" component={HandOverScreen} options={modal("Hand it over")} />
        <Stack.Screen name="SignIn" component={SignInScreen} options={modal("")} />
        <Stack.Screen name="SignUp" component={SignUpScreen} options={modal("")} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
