import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "../components/common/Icon";
import { IconButton } from "../components/common/IconButton";
import { Logo } from "../components/common/Logo";
import { Txt } from "../components/common/Txt";
import { DaysScreen } from "../screens/DaysScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { MaterialsScreen } from "../screens/MaterialsScreen";
import { PickupsScreen } from "../screens/PickupsScreen";
import { ReportScreen } from "../screens/ReportScreen";
import { RoundScreen } from "../screens/RoundScreen";
import { useRole, useSession } from "../state/sessionStore";
import { font, space, type } from "../theme/tokens";
import { useColors } from "../theme/useTheme";
import type { TabParams } from "./types";

const Tab = createBottomTabNavigator<TabParams>();

const icons: Record<keyof TabParams, IconName> = { Home: "home-outline", Materials: "layers-outline", Pickups: "package-variant-closed", Round: "truck-outline", Days: "calendar-month-outline", Report: "chart-bar" };

const Brand = () => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: space.s }}>
    <Logo size={34} />
    <Txt variant="title" accessibilityRole="header">GreenCollect</Txt>
  </View>
);

/** Each role gets the three places it needs. */
export function Tabs() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const role = useRole();
  const society = useSession((s) => s.user?.society?.name);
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
          <View style={{ backgroundColor: focused ? c.action : "transparent", borderRadius: 6, width: 56, height: 28, alignItems: "center", justifyContent: "center" }}>
            <Icon name={icons[route.name]} tone={focused ? "background" : "muted"} size={20} />
          </View>
        ),
        tabBarIconStyle: { width: 56, height: 30 },
        tabBarActiveTintColor: c.action,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18 },
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.border, height: 66 + insets.bottom, paddingTop: 6 },
        headerStyle: { backgroundColor: c.background },
        headerShadowVisible: false,
        headerTitleAlign: "left",
        headerTitleStyle: { ...type.title, color: c.text },
      })}
    >
      {role === "COLLECTOR" ? (
        <>
          <Tab.Screen name="Round" component={RoundScreen} options={{ title: "Round" }} />
          <Tab.Screen name="Pickups" component={PickupsScreen} options={{ title: "Requests" }} />
          <Tab.Screen name="Days" component={DaysScreen} options={{ title: "Days" }} />
        </>
      ) : role === "MANAGER" ? (
        <>
          <Tab.Screen name="Report" component={ReportScreen} options={{ title: "Report", headerTitle: society }} />
          <Tab.Screen name="Pickups" component={PickupsScreen} options={{ title: "Pickups" }} />
          <Tab.Screen name="Days" component={DaysScreen} options={{ title: "Days", headerTitle: "Pickup days" }} />
        </>
      ) : (
        <>
          <Tab.Screen name="Home" component={HomeScreen} options={{ title: "Home", headerTitle: Brand }} />
          <Tab.Screen name="Materials" component={MaterialsScreen} options={{ title: "Materials", headerTitle: "What we accept" }} />
          <Tab.Screen name="Pickups" component={PickupsScreen} options={{ title: "Pickups" }} />
        </>
      )}
    </Tab.Navigator>
  );
}
