import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "../components/common/Icon";
import { IconButton } from "../components/common/IconButton";
import { Logo } from "../components/common/Logo";
import { Txt } from "../components/common/Txt";
import { ExploreScreen } from "../screens/ExploreScreen";
import { HostingScreen } from "../screens/HostingScreen";
import { MineScreen } from "../screens/MineScreen";
import { useIsOrganiser } from "../state/sessionStore";
import { font, space, type } from "../theme/tokens";
import { useColors } from "../theme/useTheme";
import type { TabParams } from "./types";

const Tab = createBottomTabNavigator<TabParams>();

const icons: Record<keyof TabParams, IconName> = { Hosting: "bullhorn-outline", Explore: "hexagon-multiple-outline", Mine: "ticket-confirmation-outline" };

const Brand = () => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: space.s }}>
    <Logo size={34} />
    <Txt variant="title" accessibilityRole="header">EventHive</Txt>
  </View>
);

/** All events and your own. Organisers start at the ones they run. */
export function Tabs() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const organiser = useIsOrganiser();
  const navigation = useNavigation();
  return (
    <Tab.Navigator
      key={String(organiser)} // another person, another set of tabs: start at the first one
      screenOptions={({ route }) => ({
        headerRight: () => (
          <View style={{ paddingRight: space.s }}>
            <IconButton icon="account-circle-outline" label="Account and settings" onPress={() => navigation.navigate("Account")} />
          </View>
        ),
        tabBarIcon: ({ focused }) => (
          <View style={{ backgroundColor: focused ? c.action : "transparent", borderRadius: 14, width: 56, height: 28, alignItems: "center", justifyContent: "center" }}>
            <Icon name={icons[route.name]} tone={focused ? "onAction" : "muted"} size={20} />
          </View>
        ),
        tabBarIconStyle: { width: 56, height: 30 },
        tabBarActiveTintColor: c.text,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18 },
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.border, height: 66 + insets.bottom, paddingTop: 6 },
        headerStyle: { backgroundColor: c.background },
        headerShadowVisible: false,
        headerTitleAlign: "left",
        headerTitleStyle: { ...type.title, color: c.text },
      })}
    >
      {organiser ? <Tab.Screen name="Hosting" component={HostingScreen} options={{ title: "Hosting", headerTitle: "Events you run" }} /> : null}
      <Tab.Screen name="Explore" component={ExploreScreen} options={{ headerTitle: Brand }} />
      <Tab.Screen name="Mine" component={MineScreen} options={{ title: "My events" }} />
    </Tab.Navigator>
  );
}
