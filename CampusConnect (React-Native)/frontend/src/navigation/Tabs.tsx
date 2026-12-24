import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "../components/common/Icon";
import { IconButton } from "../components/common/IconButton";
import { Logo } from "../components/common/Logo";
import { Txt } from "../components/common/Txt";
import { BoardScreen } from "../screens/BoardScreen";
import { DeskScreen } from "../screens/DeskScreen";
import { MineScreen } from "../screens/MineScreen";
import { useRole } from "../state/sessionStore";
import { font, space, type } from "../theme/tokens";
import { useColors } from "../theme/useTheme";
import type { TabParams } from "./types";

const Tab = createBottomTabNavigator<TabParams>();

const icons: Record<keyof TabParams, IconName> = { Desk: "tray-full", Board: "view-grid-outline", Mine: "key-outline" };

const Brand = () => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: space.s }}>
    <Logo size={32} />
    <Txt variant="title" accessibilityRole="header">CampusConnect</Txt>
  </View>
);

/** The board and your own things. Staff start at their desk. */
export function Tabs() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const role = useRole();
  const navigation = useNavigation();
  return (
    <Tab.Navigator
      key={role} // another person, another set of tabs: start at the first one
      screenOptions={({ route }) => ({
        headerRight: () => (
          <View style={{ paddingRight: space.s }}>
            <IconButton icon="account-circle-outline" label="Account and settings" onPress={() => navigation.navigate("Account")} />
          </View>
        ),
        tabBarIcon: ({ focused }) => (
          <View style={{ backgroundColor: focused ? c.text : "transparent", borderRadius: 6, width: 56, height: 28, alignItems: "center", justifyContent: "center" }}>
            <Icon name={icons[route.name]} tone={focused ? "background" : "muted"} size={20} />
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
      {role === "STAFF" ? <Tab.Screen name="Desk" component={DeskScreen} options={{ title: "Desk", headerTitle: "Lost and found desk" }} /> : null}
      <Tab.Screen name="Board" component={BoardScreen} options={{ title: "Board", headerTitle: Brand }} />
      <Tab.Screen name="Mine" component={MineScreen} options={{ title: "Mine" }} />
    </Tab.Navigator>
  );
}
