import type { NavigatorScreenParams } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { EventInfo } from "../models/event";
import type { Registration } from "../models/registration";

/** Hosting is only there for organisers; see Tabs.tsx. */
export type TabParams = {
  Hosting: undefined;
  Explore: undefined;
  Mine: undefined;
};

export type RootParams = {
  Welcome: undefined;
  Connection: undefined;
  Tabs: NavigatorScreenParams<TabParams> | undefined;
  EventDetails: { id: number };
  Register: { event: EventInfo };
  Registered: { registration: Registration };
  /** Without an event: a new one. */
  EventForm: { event?: EventInfo } | undefined;
  People: { event: EventInfo };
  Account: undefined;
  SignIn: undefined;
  SignUp: undefined;
};

declare global {
  namespace ReactNavigation {
    // Lets useNavigation() know every screen and its parameters
    interface RootParamList extends RootParams {}
  }
}

export type ScreenProps<Name extends keyof RootParams> = NativeStackScreenProps<RootParams, Name>;
