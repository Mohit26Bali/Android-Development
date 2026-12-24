import { DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator, type NativeStackNavigationOptions } from "@react-navigation/native-stack";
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
import { SignInScreen } from "../screens/SignInScreen";
import { SignUpScreen } from "../screens/SignUpScreen";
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
  const base = useColorScheme() === "dark" ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: c.background, card: c.background, text: c.text, border: c.border, primary: c.action },
  };
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator screenOptions={{ headerTitleStyle: { fontFamily: font.semibold, fontSize: 20 }, headerShadowVisible: false }}>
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
