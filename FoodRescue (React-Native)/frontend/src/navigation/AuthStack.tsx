// The screens a logged-out user can see: Login and Sign up.
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { LoginScreen } from "../screens/LoginScreen";
import { makePlaceholder } from "../screens/PlaceholderScreen";
import { theme } from "../theme";
import { AuthStackParamList } from "./types";

const Stack = createNativeStackNavigator<AuthStackParamList>();

// Sign-up is replaced by the real screen in a later step
const SignUpScreen = makePlaceholder("Sign up", "The sign-up screen comes later.");

export function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} options={{ headerShown: true, title: "Create account" }} />
    </Stack.Navigator>
  );
}
