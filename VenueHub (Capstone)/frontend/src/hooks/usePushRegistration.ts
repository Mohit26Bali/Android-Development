/**
 * usePushRegistration.ts: once signed in, registers this phone for push and opens the notifications list when a notice is tapped.
 *
 * Layer:   hook
 * Uses:    services/pushService, expo-router (to open the list)
 * Used by: navigation/RoleTabs (so it runs once for every signed-in person)
 * Why:     one place decides when push is set up: right after sign-in, never before (the backend needs the login to know
 *          whose phone it is). A refusal or a missing push service changes nothing else in the app.
 */
import { useRouter } from "expo-router";
import { useEffect } from "react";

import { onNoticeTapped, registerThisDevice, showNoticesWhileOpen } from "../services/pushService";

export function usePushRegistration() {
  const router = useRouter();
  useEffect(() => {
    showNoticesWhileOpen();
    void registerThisDevice();
    return onNoticeTapped(() => router.push("/notifications"));
  }, [router]);
}
