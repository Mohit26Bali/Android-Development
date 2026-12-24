// Look shared by all the bottom tab bars, so they cannot drift apart.
import { BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "../components/common/Icon";
import { IconName } from "../components/common/icons/iconData";
import { components, theme, typography } from "../theme";

const c = theme.colors;

// How tall the tab bar must be. `bottomInset` is the space the phone keeps for its own
// controls (the Android back / home / recents buttons or gesture bar). Without it the
// tabs sit underneath those controls and are hard to tap.
export function getTabBarSizing(bottomInset: number) {
  return {
    height: components.tabBar.height + bottomInset, // the tabs' own height PLUS the phone's space
    paddingTop: 6,
    paddingBottom: bottomInset + 4,
  };
}

// Options for a tab navigator as a whole. Call it inside the tabs component (it reads the phone's insets).
export function useTabScreenOptions(): BottomTabNavigationOptions {
  const insets = useSafeAreaInsets();
  return {
    headerStyle: { backgroundColor: c.headerBackground },
    headerTitleStyle: { color: c.textPrimary, fontWeight: typography.fontWeight.bold },
    headerShadowVisible: false,
    tabBarHideOnKeyboard: true, // more room for the form while typing
    tabBarStyle: { ...getTabBarSizing(insets.bottom), backgroundColor: c.tabBarBackground, borderTopColor: c.border },
    tabBarLabelStyle: { fontSize: components.tabBar.labelSize, fontWeight: typography.fontWeight.semibold },
    tabBarActiveTintColor: c.tabBarActive,
    tabBarInactiveTintColor: c.tabBarInactive,
  };
}

// Options for one tab: its title and brand icon (full colour when selected, softer when not).
export function tabOptions(title: string, icon: IconName): BottomTabNavigationOptions {
  return {
    title,
    tabBarIcon: ({ focused }) => <Icon name={icon} size={components.icon.lg - 4} muted={!focused} />,
  };
}
