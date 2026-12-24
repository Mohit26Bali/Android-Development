// Bottom tabs for the demo operator: donations waiting for pickup, profile.
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { ToCompleteScreen } from "../screens/ToCompleteScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { tabOptions, useTabScreenOptions } from "./tabOptions";
import { OperatorTabsParamList } from "./types";

const Tab = createBottomTabNavigator<OperatorTabsParamList>();


export function OperatorTabs() {
  return (
    <Tab.Navigator screenOptions={useTabScreenOptions()}>
      <Tab.Screen name="ToComplete" component={ToCompleteScreen} options={tabOptions("To complete", "reserve")} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={tabOptions("Profile", "profile")} />
    </Tab.Navigator>
  );
}
