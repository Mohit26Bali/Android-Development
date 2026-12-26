/**
 * demoAccounts.ts: the team's demo logins, for quick-fill buttons on the sign-in screen.
 *
 * Layer:   util (plain data)
 * Used by: DemoLogins.tsx, only when EXPO_PUBLIC_SHOW_DEMO_LOGINS is "true"
 * Why:     typing an email and password during a demo is slow and error-prone. These accounts are made
 *          by the backend's demo data (UserSeed). The password is a documented demo credential, not a
 *          secret. Real users never see this list because the switch is off by default.
 */
export const DEMO_PASSWORD = "Demo@1234";

export const DEMO_ACCOUNTS = [
  { name: "Mohit Bali", role: "Admin", email: "mohit.bali@venuehub.com" },
  { name: "Sachin Suryawanshi", role: "Member", email: "sachin.suryawanshi@venuehub.com" },
  { name: "Vinod", role: "Member", email: "vinod@venuehub.com" },
  { name: "Sai Vivek", role: "Member", email: "sai.vivek@venuehub.com" },
  // Always has no bookings and no notifications: use it to show the empty screens.
  { name: "Demo Guest", role: "Member", email: "guest@venuehub.com" },
] as const;
