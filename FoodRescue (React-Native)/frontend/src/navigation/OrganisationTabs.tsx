// Bottom tabs for a recipient organisation: discover donations, my reservations, profile.
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { DiscoverScreen } from "../screens/DiscoverScreen";
import { MyReservationsScreen } from "../screens/MyReservationsScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { tabOptions, useTabScreenOptions } from "./tabOptions";
import { OrganisationTabsParamList } from "./types";

const Tab = createBottomTabNavigator<OrganisationTabsParamList>();


export function OrganisationTabs() {
  return (
    <Tab.Navigator screenOptions={useTabScreenOptions()}>
      <Tab.Screen name="Discover" component={DiscoverScreen} options={tabOptions("Discover", "discover")} />
      <Tab.Screen name="MyReservations" component={MyReservationsScreen} options={tabOptions("Reservations", "reservations")} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={tabOptions("Profile", "profile")} />
    </Tab.Navigator>
  );
}
