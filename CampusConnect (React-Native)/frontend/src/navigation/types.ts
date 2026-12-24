import type { NavigatorScreenParams } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { Claimed } from "../models/claim";
import type { CategoryCode, Item, Reported, ReportType } from "../models/item";

/** Desk is only there for staff; see Tabs.tsx. */
export type TabParams = {
  Desk: undefined;
  Board: undefined;
  Mine: undefined;
};

export type RootParams = {
  Welcome: undefined;
  Connection: undefined;
  Tabs: NavigatorScreenParams<TabParams> | undefined;
  /** reference: how a guest shows that the post is theirs. */
  ItemDetails: { id: number; reference?: string };
  Report: { type?: ReportType; category?: CategoryCode } | undefined;
  Reported: { reported: Reported; photoFailed: boolean };
  Claim: { item: Item };
  Claimed: { claimed: Claimed };
  FindReference: undefined;
  Review: { itemId: number };
  HandOver: { claimId: number; item: Item; claimantName: string };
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
