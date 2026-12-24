// What a logged-in user sees: their role's tabs, with detail screens that open on top.
// The tabs differ per role, the detail screens are shared.
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ComponentType } from "react";

import { Role } from "../models/auth";
import { DonationDetailsScreen } from "../screens/DonationDetailsScreen";
import { EditDonationScreen } from "../screens/EditDonationScreen";
import { HelpScreen } from "../screens/HelpScreen";
import { ReservationConfirmationScreen } from "../screens/ReservationConfirmationScreen";
import { theme, typography } from "../theme";
import { DonorTabs } from "./DonorTabs";
import { OperatorTabs } from "./OperatorTabs";
import { OrganisationTabs } from "./OrganisationTabs";
import { AppStackParamList } from "./types";

const Stack = createNativeStackNavigator<AppStackParamList>();


const TABS_FOR_ROLE: Record<Role, ComponentType> = {
  DONOR: DonorTabs,
  ORGANISATION: OrganisationTabs,
  OPERATOR: OperatorTabs,
};

export function AppStack({ role }: { role: Role }) {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.headerBackground },
        headerTitleStyle: { fontWeight: typography.fontWeight.bold },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="Tabs" component={TABS_FOR_ROLE[role]} options={{ headerShown: false }} />
      <Stack.Screen name="DonationDetails" component={DonationDetailsScreen} options={{ title: "Donation details" }} />
      <Stack.Screen name="EditDonation" component={EditDonationScreen} options={{ title: "Edit donation" }} />
      <Stack.Screen name="Help" component={HelpScreen} options={{ title: "Help and food safety" }} />
      <Stack.Screen
        name="ReservationConfirmation"
        component={ReservationConfirmationScreen}
        options={{ title: "Reservation", headerBackVisible: false, gestureEnabled: false }}
      />
    </Stack.Navigator>
  );
}
