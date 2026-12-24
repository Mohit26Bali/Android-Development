// The donor's controls on their own donation: Edit and Withdraw while it is still available,
// and a plain sentence once it is not (so the missing buttons are explained).
import { StyleSheet, View } from "react-native";

import { useWithdrawDonation } from "../../hooks/useWithdrawDonation";
import { Donation } from "../../models/donation";
import { spacing } from "../../theme";
import { canManage } from "../../utils/donations";
import { Button } from "../common/Button";
import { InlineMessage } from "../feedback/InlineMessage";

interface DonorActionsProps {
  donation: Donation;
  userId: number;
  onEdit: () => void;
  onChanged: () => void; // reload or leave the screen after a withdraw
}

const WHY: Record<string, string> = {
  RESERVED: "An organisation has reserved this donation, so it can no longer be changed or withdrawn.",
  COMPLETED: "This donation has been collected.",
  WITHDRAWN: "You withdrew this donation.",
};

export function DonorActions({ donation, userId, onEdit, onChanged }: DonorActionsProps) {
  const { withdrawing, confirm } = useWithdrawDonation(donation.id, onChanged);

  if (donation.donorId !== userId) return null;
  if (!canManage(donation, userId)) {
    return <InlineMessage kind={donation.status === "RESERVED" ? "info" : "success"} message={WHY[donation.status]} />;
  }
  return (
    <View style={styles.row}>
      <Button style={styles.flex} title="Edit" variant="secondary" size="lg" onPress={onEdit} disabled={withdrawing} />
      <Button style={styles.flex} title="Withdraw" variant="danger" size="lg" onPress={confirm} loading={withdrawing} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
});
