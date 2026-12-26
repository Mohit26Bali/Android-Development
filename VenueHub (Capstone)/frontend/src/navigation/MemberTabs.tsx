/**
 * MemberTabs.tsx: the bottom tab bar for the signed-in app.
 *
 * Layer:   navigation
 * Uses:    expo-router's <Tabs>, components/common/Icon, theme
 * Used by: app/(app)/(tabs)/_layout.tsx
 * Why:     the design system's tab bar is always labelled, with an icon above each word, and the active tab is
 *          petrol with a 3px bar on top. Tabs so far: Facilities and Account. My bookings joins them with the
 *          booking screens, and an administrator gets their own set (Reservations, Block slots, Account).
 */
import { Tabs } from "expo-router";
import { ColorValue, StyleSheet, View } from "react-native";

import { Icon } from "@/components/common/Icon";
import { IconName } from "@/components/common/iconData";
import { colors, type } from "@/theme";

// The icon with the active marker above it.
function TabIcon({ name, color, focused }: { name: IconName; color: ColorValue; focused: boolean }) {
  return (
    <View style={styles.iconBox}>
      {focused ? <View style={styles.marker} /> : null}
      <Icon name={name} size={24} color={color} />
    </View>
  );
}

export function MemberTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { ...type.nav },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 68, paddingTop: 8 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Facilities", tabBarIcon: ({ color, focused }) => <TabIcon name="house" color={color} focused={focused} /> }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: "Account", tabBarIcon: ({ color, focused }) => <TabIcon name="users" color={color} focused={focused} /> }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconBox: { alignItems: "center" },
  // A 3px bar above the active icon, as the design system asks.
  marker: { position: "absolute", top: -9, width: 32, height: 3, borderRadius: 2, backgroundColor: colors.primary },
});
