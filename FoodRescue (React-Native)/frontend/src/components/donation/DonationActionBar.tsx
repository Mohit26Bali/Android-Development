// The bar pinned to the bottom of the details screen. Organisation: Reserve. Operator: Mark collected. Donor: Edit and Withdraw (their own).
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Role } from "../../models/auth";
import { Donation } from "../../models/donation";
import { Reservation } from "../../models/reservation";
import { spacing, theme } from "../../theme";
import { CompleteSection } from "./CompleteSection";
import { DonorActions } from "./DonorActions";
import { ReserveBar } from "./ReserveBar";

interface DonationActionBarProps {
  donation: Donation;
  role: Role;
  onReserved: (reservation: Reservation) => void;
  onChanged: () => void;
  userId: number;
  onEdit: () => void;
}

export function DonationActionBar({ donation, role, onReserved, onChanged, userId, onEdit }: DonationActionBarProps) {
  const insets = useSafeAreaInsets();
  if (role === "DONOR" && donation.donorId !== userId) return null;

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + spacing.md }]}>
      {role === "DONOR" ? (
        <DonorActions donation={donation} userId={userId} onEdit={onEdit} onChanged={onChanged} />
      ) : role === "ORGANISATION" ? (
        <ReserveBar donation={donation} onReserved={onReserved} onRefused={onChanged} />
      ) : (
        <CompleteSection donation={donation} onFinished={onChanged} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.base,
    gap: spacing.sm,
  },
});
