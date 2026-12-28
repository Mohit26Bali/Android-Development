/**
 * RoleTabs.tsx: picks the tab bar that matches who is signed in.
 *
 * Layer:   navigation
 * Uses:    store (the signed-in role), MemberTabs, AdminTabs
 * Used by: app/(app)/(tabs)/_layout.tsx
 * Why:     one route folder, two tab bars. The role comes from the login answer, and the router rebuilds the bar
 *          when it changes (for example after signing out and in as someone else).
 */
import { usePushRegistration } from "@/hooks/usePushRegistration";
import { View } from "react-native";

import { useAuth } from "@/store";
import { AdminTabs } from "./AdminTabs";
import { ChatLauncher } from "./ChatLauncher";
import { MemberTabs } from "./MemberTabs";

export function RoleTabs() {
  const { session } = useAuth();
  usePushRegistration(); // push needs the signed-in login, and the tabs only exist while signed in
  if (session?.role === "ADMIN") return <AdminTabs />;
  return (
    <View style={{ flex: 1 }}>
      <MemberTabs />
      <ChatLauncher />
    </View>
  );
}
