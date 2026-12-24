// Bottom tabs for a donor: their donations, create a donation, profile.
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { CreateDonationScreen } from "../screens/CreateDonationScreen";
import { MyDonationsScreen } from "../screens/MyDonationsScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { tabOptions, useTabScreenOptions } from "./tabOptions";
import { DonorTabsParamList } from "./types";

const Tab = createBottomTabNavigator<DonorTabsParamList>();


export function DonorTabs() {
  return (
    <Tab.Navigator screenOptions={useTabScreenOptions()}>
      <Tab.Screen name="MyDonations" component={MyDonationsScreen} options={tabOptions("My donations", "donations")} />
      <Tab.Screen name="CreateDonation" component={CreateDonationScreen} options={tabOptions("Donate", "create-donation")} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={tabOptions("Profile", "profile")} />
    </Tab.Navigator>
  );
}
