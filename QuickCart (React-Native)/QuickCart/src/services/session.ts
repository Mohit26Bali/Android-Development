import { router } from "expo-router";
import { unregisterDevicePushToken } from "./pushTokenService";
import { removeSession } from "./tokenService";

// The login is over (the user logged out, or the token expired): forget the
// token and the saved profile, and go to the login screen.
export async function endSession(): Promise<void> {
  // Stop push notifications to this phone first: the backend needs the login
  // token for that, and it is deleted on the next line.
  await unregisterDevicePushToken();
  await removeSession();
  router.replace("/login");
}
