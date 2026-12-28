/**
 * AdminTabs.tsx: the bottom tab bar for an administrator: Reservations, Block slots, Account.
 *
 * Layer:   navigation
 * Uses:    expo-router's <Tabs>, TabIcon, tabStyle
 * Used by: RoleTabs
 * Why:     an administrator looks after the venue instead of booking it, so the member's tabs (Facilities, My
 *          bookings) are hidden and theirs are shown: Reservations, Block slots, Facilities (add and edit them, set
 *          prices, and manage booking purposes) and Account.
 */
import { Tabs } from "expo-router";

import { TabIcon } from "./TabIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tabScreenOptions } from "./tabStyle";

export function AdminTabs() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={tabScreenOptions(insets.bottom)}>
      <Tabs.Screen name="dashboard" options={{ title: "Dashboard", tabBarIcon: ({ color, focused }) => <TabIcon name="chart-column" color={color} focused={focused} /> }} />
      <Tabs.Screen name="reservations" options={{ title: "Reservations", tabBarIcon: ({ color, focused }) => <TabIcon name="calendar-days" color={color} focused={focused} /> }} />
      <Tabs.Screen name="blocks" options={{ title: "Block slots", tabBarIcon: ({ color, focused }) => <TabIcon name="ban" color={color} focused={focused} /> }} />
      <Tabs.Screen name="manage" options={{ title: "Facilities", tabBarIcon: ({ color, focused }) => <TabIcon name="house" color={color} focused={focused} /> }} />
      <Tabs.Screen name="account" options={{ title: "Account", tabBarIcon: ({ color, focused }) => <TabIcon name="user" color={color} focused={focused} /> }} />
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="bookings" options={{ href: null }} />
    </Tabs>
  );
}
