import { router } from "expo-router";
import { removeSession } from "./tokenService";

// The login is over (the user logged out, or the token expired): forget the
// token and the saved profile, and go to the login screen.
export async function endSession(): Promise<void> {
  await removeSession();
  router.replace("/login");
}
