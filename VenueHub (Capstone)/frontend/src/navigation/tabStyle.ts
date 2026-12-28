/**
 * tabStyle.ts: the options both tab bars share.
 *
 * Layer:   navigation
 * Uses:    theme
 * Used by: MemberTabs, AdminTabs
 * Why:     one place for the tab bar's colours, label style and height, so a member and an administrator see the
 *          same bar with different tabs. The height includes the phone's bottom inset (the Android
 *          home/back buttons or gesture line), otherwise the system buttons draw over the tabs.
 */
import { colors, type } from "@/theme";

export function tabScreenOptions(bottomInset: number) {
  return {
    headerShown: false,
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.textMuted,
    tabBarLabelStyle: { ...type.nav },
    tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 68 + bottomInset, paddingTop: 8, paddingBottom: bottomInset > 0 ? bottomInset : 8 },
  };
}
