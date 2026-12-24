import { BottomTabBar, createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { View } from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "../components/common/Icon";
import { RideBar } from "../components/ride/RideBar";
import { AlertsScreen } from "../screens/AlertsScreen";
import { MapScreen } from "../screens/MapScreen";
import { NowScreen } from "../screens/NowScreen";
import { RoutesScreen } from "../screens/RoutesScreen";
import { font, type } from "../theme/tokens";
import { useColors } from "../theme/useTheme";
import type { TabParams } from "./types";

const Tab = createBottomTabNavigator<TabParams>();

const icons: Record<keyof TabParams, IconName> = { Now: "bus-clock", Map: "map-outline", Routes: "map-marker-path", Alerts: "bell-alert-outline" };

export function Tabs() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      // The sharing bar sits on top of the tabs, so nobody forgets that their ride is being shared
      tabBar={(props) => (
        <>
          <RideBar />
          <BottomTabBar {...props} />
        </>
      )}
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => (
          <View style={{ backgroundColor: focused ? c.text : "transparent", borderRadius: 14, width: 56, height: 28, alignItems: "center", justifyContent: "center" }}>
            <Icon name={icons[route.name]} tone={focused ? "background" : "muted"} size={20} />
          </View>
        ),
        tabBarIconStyle: { width: 56, height: 30 },
        tabBarActiveTintColor: c.text,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18 },
        // Anek is a tall typeface: the standard 49 points would cut the labels off
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.border, height: 66 + insets.bottom, paddingTop: 6 },
        headerStyle: { backgroundColor: c.background },
        headerShadowVisible: false,
        headerTitleAlign: "left",
        headerTitleStyle: { ...type.title, color: c.text },
      })}
    >
      <Tab.Screen
        name="Now"
        component={NowScreen}
        options={{ headerShown: false }}
      />
      <Tab.Screen name="Map" component={MapScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Routes" component={RoutesScreen} />
      <Tab.Screen name="Alerts" component={AlertsScreen} />
    </Tab.Navigator>
  );
}
