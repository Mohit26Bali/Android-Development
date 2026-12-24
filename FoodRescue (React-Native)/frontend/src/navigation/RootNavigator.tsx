// The top of the app: decides between the splash, the login screens and the main app.
import { NavigationContainer } from "@react-navigation/native";

import { LoadingView } from "../components/feedback/LoadingView";
import { useAuth } from "../context/AuthContext";
import { AppStack } from "./AppStack";
import { AuthStack } from "./AuthStack";
import { navTheme } from "./navTheme";
import { routeFor } from "./routeFor";

export function RootNavigator() {
  const { initializing, session } = useAuth();
  const route = routeFor(initializing, session);

  // Looking up the saved login (takes a moment at start-up)
  if (route === "loading") return <LoadingView message="Starting FoodRescue..." />;

  return (
    <NavigationContainer theme={navTheme}>
      {/* Logging in or out switches the whole navigator, so back never leads to the other side */}
      {route === "auth" ? <AuthStack /> : <AppStack role={route} />}
    </NavigationContainer>
  );
}
