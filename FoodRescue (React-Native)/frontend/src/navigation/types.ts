// The names of the screens and what each one needs when you open it.
// TypeScript uses these so a wrong screen name or a missing value is caught while typing.
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { CompositeScreenProps, NavigatorScreenParams } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import { Donation } from "../models/donation";
import { Reservation } from "../models/reservation";

// Before login
export type AuthStackParamList = {
  Login: undefined; // "undefined" = the screen needs no values
  SignUp: undefined;
};

// After login: the role's tabs first, with detail screens that open on top of them
export type AppStackParamList = {
  Tabs: NavigatorScreenParams<OrganisationTabsParamList> | undefined; // lets a screen open a given tab, e.g. { screen: "MyReservations" }
  DonationDetails: { donationId: number };
  ReservationConfirmation: { reservation: Reservation };
  EditDonation: { donation: Donation };
  Help: undefined;
};

// The bottom tabs of each role
export type DonorTabsParamList = {
  MyDonations: undefined;
  CreateDonation: undefined;
  Profile: undefined;
};

export type OrganisationTabsParamList = {
  Discover: undefined;
  MyReservations: undefined;
  Profile: undefined;
};

export type OperatorTabsParamList = {
  ToComplete: undefined;
  Profile: undefined;
};

// Props for a screen that sits in a tab AND can open the detail screens above the tabs.
// Example: function DiscoverScreen({ navigation }: OrganisationTabScreenProps<"Discover">)
export type OrganisationTabScreenProps<T extends keyof OrganisationTabsParamList> = CompositeScreenProps<
  BottomTabScreenProps<OrganisationTabsParamList, T>,
  NativeStackScreenProps<AppStackParamList>
>;
export type DonorTabScreenProps<T extends keyof DonorTabsParamList> = CompositeScreenProps<
  BottomTabScreenProps<DonorTabsParamList, T>,
  NativeStackScreenProps<AppStackParamList>
>;
export type OperatorTabScreenProps<T extends keyof OperatorTabsParamList> = CompositeScreenProps<
  BottomTabScreenProps<OperatorTabsParamList, T>,
  NativeStackScreenProps<AppStackParamList>
>;
