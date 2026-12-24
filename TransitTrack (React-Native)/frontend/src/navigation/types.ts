import type { NavigatorScreenParams } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { SentReport } from "../hooks/useReportForm";

export type TabParams = { Now: undefined; Map: { routeId?: number } | undefined; Routes: undefined; Alerts: undefined };

export type RootParams = {
  Welcome: undefined;
  Connection: undefined;
  Tabs: NavigatorScreenParams<TabParams> | undefined;
  RouteDetails: { routeId: number };
  ReportDetails: { reportId: number };
  PickCommute: undefined;
  ReportIssue: { routeId?: number; stopId?: number } | undefined;
  ReportSent: SentReport;
  Account: undefined;
  MyReports: undefined;
  SignIn: { reason?: string } | undefined;
  SignUp: undefined;
  Ride: { routeId: number };
};

declare global {
  namespace ReactNavigation {
    // Lets useNavigation() know every screen and its parameters
    interface RootParamList extends RootParams {}
  }
}

export type ScreenProps<Name extends keyof RootParams> = NativeStackScreenProps<RootParams, Name>;
