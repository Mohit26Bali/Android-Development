/**
 * RoleTabs.tsx: picks the tab bar that matches who is signed in.
 *
 * Layer:   navigation
 * Uses:    store (the signed-in role), MemberTabs, AdminTabs
 * Used by: app/(app)/(tabs)/_layout.tsx
 * Why:     one route folder, two tab bars. The role comes from the login answer, and the router rebuilds the bar
 *          when it changes (for example after signing out and in as someone else).
 */
import { useAuth } from "@/store";
import { AdminTabs } from "./AdminTabs";
import { MemberTabs } from "./MemberTabs";

export function RoleTabs() {
  const { session } = useAuth();
  return session?.role === "ADMIN" ? <AdminTabs /> : <MemberTabs />;
}
