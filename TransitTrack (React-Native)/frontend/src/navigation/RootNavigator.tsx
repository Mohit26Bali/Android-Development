import { DarkTheme, DefaultTheme, NavigationContainer, useNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator, type NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";

import { IconButton } from "../components/common/IconButton";
import { AccountScreen } from "../screens/AccountScreen";
import { MyReportsScreen } from "../screens/MyReportsScreen";
import { PickCommuteScreen } from "../screens/PickCommuteScreen";
import { ReportDetailsScreen } from "../screens/ReportDetailsScreen";
import { ReportIssueScreen } from "../screens/ReportIssueScreen";
import { ReportSentScreen } from "../screens/ReportSentScreen";
import { RouteDetailsScreen } from "../screens/RouteDetailsScreen";
import { RideScreen } from "../screens/RideScreen";
import { ConnectionScreen } from "../screens/ConnectionScreen";
import { SignInScreen } from "../screens/SignInScreen";
import { SignUpScreen } from "../screens/SignUpScreen";
import { WelcomeScreen } from "../screens/WelcomeScreen";
import { useSession } from "../state/sessionStore";
import { font } from "../theme/tokens";
import { useColors } from "../theme/useTheme";
import { Tabs } from "./Tabs";
import type { RootParams } from "./types";

const Stack = createNativeStackNavigator<RootParams>();

type OptionsArgs = { navigation: { goBack: () => void } };

const modal = (title: string) => ({ navigation }: OptionsArgs): NativeStackNavigationOptions => ({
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
  const theme = {
    ...base,
    colors: { ...base.colors, background: c.background, card: c.background, text: c.text, border: c.border, primary: c.action },
  };
  return (
    <NavigationContainer ref={navigation} theme={theme}>
      <Stack.Navigator initialRouteName={signedIn ? "Tabs" : "Welcome"} screenOptions={{ headerTitleStyle: { fontFamily: font.semibold, fontSize: 20 }, headerShadowVisible: false }}>
        <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Connection" component={ConnectionScreen} options={modal("Connection")} />
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="RouteDetails"
          component={RouteDetailsScreen}
          options={({ navigation, route }) => ({
            title: "",
            headerTransparent: true,
            headerTintColor: "#FFFFFF",
            // In the header itself: anything below a transparent header cannot be tapped
            headerRight: () => <IconButton icon="map-outline" label="Show on the map" tone="onRoute" onPress={() => navigation.popTo("Tabs", { screen: "Map", params: { routeId: route.params.routeId } })} />,
          })}
        />
        <Stack.Screen name="ReportDetails" component={ReportDetailsScreen} options={{ title: "", headerTransparent: true, headerTintColor: "#FFFFFF" }} />
        <Stack.Screen name="Account" component={AccountScreen} options={{ title: "", headerTransparent: true, headerTintColor: "#FFFFFF" }} />
        <Stack.Screen name="MyReports" component={MyReportsScreen} options={{ title: "My reports" }} />
        <Stack.Screen name="SignIn" component={SignInScreen} options={modal("Sign in")} />
        <Stack.Screen name="SignUp" component={SignUpScreen} options={modal("Create account")} />
        <Stack.Screen name="Ride" component={RideScreen} options={{ title: "", presentation: "modal", headerTransparent: true, headerTintColor: "#FFFFFF" }} />
        <Stack.Screen name="PickCommute" component={PickCommuteScreen} options={modal("Your stop")} />
        <Stack.Screen name="ReportIssue" component={ReportIssueScreen} options={modal("Report a problem")} />
        <Stack.Screen name="ReportSent" component={ReportSentScreen} options={{ title: "", presentation: "modal", headerTransparent: true, headerTintColor: "#FFFFFF", headerBackVisible: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
