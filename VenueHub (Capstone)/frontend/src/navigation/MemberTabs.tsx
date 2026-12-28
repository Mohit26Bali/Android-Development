/**
 * MemberTabs.tsx: the bottom tab bar for a member: Facilities, My bookings, Account.
 *
 * Layer:   navigation
 * Uses:    expo-router's <Tabs>, TabIcon, tabStyle
 * Used by: RoleTabs
 * Why:     all tab screens live in one folder, so the administrator's two (reservations, blocks) are hidden here with
 *          `href: null`. Hiding is for convenience only; the backend refuses a member who calls an admin address.
 */
import { Tabs } from "expo-router";

import { TabIcon } from "./TabIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tabScreenOptions } from "./tabStyle";

export function MemberTabs() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={tabScreenOptions(insets.bottom)}>
      <Tabs.Screen name="index" options={{ title: "Facilities", tabBarIcon: ({ color, focused }) => <TabIcon name="house" color={color} focused={focused} /> }} />
      <Tabs.Screen name="bookings" options={{ title: "My bookings", tabBarIcon: ({ color, focused }) => <TabIcon name="calendar-check" color={color} focused={focused} /> }} />
      <Tabs.Screen name="account" options={{ title: "Account", tabBarIcon: ({ color, focused }) => <TabIcon name="user" color={color} focused={focused} /> }} />
      <Tabs.Screen name="reservations" options={{ href: null }} />
      <Tabs.Screen name="dashboard" options={{ href: null }} />
      <Tabs.Screen name="blocks" options={{ href: null }} />
      <Tabs.Screen name="manage" options={{ href: null }} />
    </Tabs>
  );
}
