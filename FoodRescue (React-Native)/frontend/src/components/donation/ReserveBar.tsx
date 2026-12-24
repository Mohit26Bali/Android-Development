// The organisation's sticky bar: when to collect by, and the Reserve button that opens the sheet.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useNow } from "../../hooks/useNow";
import { Donation } from "../../models/donation";
import { Reservation } from "../../models/reservation";
import { spacing, theme, typography } from "../../theme";
import { reserveBlockReason } from "../../utils/donations";
import { formatDateTime, timeLeft } from "../../utils/format";
import { Button } from "../common/Button";
import { InlineMessage } from "../feedback/InlineMessage";
import { ReserveSheet } from "./ReserveSheet";

interface ReserveBarProps {
  donation: Donation;
  onReserved: (reservation: Reservation) => void;
  onRefused: () => void;
}

export function ReserveBar({ donation, onReserved, onRefused }: ReserveBarProps) {
  const [open, setOpen] = useState(false);
  const now = useNow();
  const blocked = reserveBlockReason(donation, now);

  if (blocked) return <InlineMessage kind="info" message={blocked} />;

  return (
    <>
      <View style={styles.row}>
        <View style={styles.info}>
          <Text style={styles.label}>Collect before</Text>
          <Text style={styles.value}>{formatDateTime(donation.availableUntil)}</Text>
          <Text style={styles.label}>{timeLeft(donation.availableUntil, now)}</Text>
        </View>
        <Button title="Reserve" size="lg" onPress={() => setOpen(true)} style={styles.button} />
      </View>
      <ReserveSheet donation={donation} visible={open} onClose={() => setOpen(false)} onReserved={onReserved} onRefused={onRefused} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.base },
  info: { flex: 1 },
  label: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary },
  value: { fontSize: typography.fontSize.base, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  button: { minWidth: 140 },
});
