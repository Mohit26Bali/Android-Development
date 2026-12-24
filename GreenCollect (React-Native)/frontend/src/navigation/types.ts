import type { NavigatorScreenParams } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { Booked, Status } from "../models/pickup";

/** Which of these are shown depends on the role; see Tabs.tsx. */
export type TabParams = {
  Home: undefined;
  Materials: undefined;
  Pickups: { status?: Status } | undefined;
  Round: undefined;
  Days: undefined;
  Report: undefined;
};

export type RootParams = {
  Welcome: undefined;
  Connection: undefined;
  Tabs: NavigatorScreenParams<TabParams> | undefined;
  PickupDetails: { id: number; reference?: string; justWeighed?: boolean };
  Book: { categoryId?: number } | undefined;
  Booked: { booked: Booked };
  FindBooking: undefined;
  WeighIn: { id: number };
  Missed: { id: number; scheduled: string };
  RoundMap: undefined;
  AddDay: undefined;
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
