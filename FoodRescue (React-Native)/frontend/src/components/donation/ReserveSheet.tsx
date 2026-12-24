// The sheet that opens from "Reserve": a short summary, the optional pickup note and the confirm button.
import { StyleSheet, Text, View } from "react-native";

import { toastStore } from "../../context/toastStore";
import { useReserve } from "../../hooks/useReserve";
import { Donation } from "../../models/donation";
import { Reservation } from "../../models/reservation";
import { spacing, theme, typography } from "../../theme";
import { quantityLabel } from "../../utils/donations";
import { formatDateTime } from "../../utils/format";
import { BottomSheet } from "../common/BottomSheet";
import { Button } from "../common/Button";
import { TextField } from "../common/TextField";
import { InlineMessage } from "../feedback/InlineMessage";

interface ReserveSheetProps {
  donation: Donation;
  visible: boolean;
  onClose: () => void;
  onReserved: (reservation: Reservation) => void;
  onRefused: () => void;
}

export function ReserveSheet({ donation, visible, onClose, onReserved, onRefused }: ReserveSheetProps) {
  const { note, setNote, submitting, error, reserve } = useReserve(
    donation.id,
    (reservation) => {
      onClose();
      onReserved(reservation);
    },
    (message) => {
      // Someone else was faster: close the sheet, say so, and let the screen reload its status
      onClose();
      toastStore.show(message, "error", 4200);
      onRefused();
    }
  );

  return (
    <BottomSheet visible={visible} onClose={submitting ? () => undefined : onClose} title="Reserve this donation">
      <View style={styles.summary}>
        <Text style={styles.name}>{donation.title}</Text>
        <Text style={styles.line}>
          {quantityLabel(donation)} from {donation.donorName}
        </Text>
        <Text style={styles.line}>Pickup: {donation.pickupLocation}</Text>
        <Text style={styles.line}>Collect before {formatDateTime(donation.availableUntil)}</Text>
      </View>

      {error ? <InlineMessage kind="error" message={error} /> : null}

      <TextField
        label="Pickup note (optional)"
        value={note}
        onChangeText={setNote}
        placeholder="For example: our van arrives at 6 pm"
        maxLength={255}
        editable={!submitting}
      />
      <Button title="Confirm reservation" size="lg" onPress={reserve} loading={submitting} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing.xxs },
  name: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  line: { fontSize: typography.fontSize.base, color: theme.colors.textSecondary },
});
