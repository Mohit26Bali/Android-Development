// One donation in a list: what it is, who gives it, how much, where, and how long is left.
// Tap it to open the details. Used on Discover and, with `showStatus`, in the donor's own list.
import { StyleSheet, Text, View } from "react-native";

import { StatusBadge } from "../common/StatusBadge";
import { Card } from "../common/Card";
import { Donation } from "../../models/donation";
import { brand, radius, spacing, theme, typography } from "../../theme";
import { CATEGORY_LABELS } from "../../utils/categories";
import { useNow } from "../../hooks/useNow";
import { displayStatus, isUrgent, quantityLabel } from "../../utils/donations";
import { formatDateTime, timeLeft } from "../../utils/format";

interface DonationCardProps {
  donation: Donation;
  onPress: () => void;
  showStatus?: boolean; // true on lists where the status differs between items
}

export function DonationCard({ donation, onPress, showStatus = false }: DonationCardProps) {
  const now = useNow(); // re-draws once a minute so "2h 10m left" and "Expired" stay true
  const left = timeLeft(donation.availableUntil, now);
  const urgent = isUrgent(donation.availableUntil, now);

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${donation.title}, ${quantityLabel(donation)}, from ${donation.donorName}, ${left}`}
    >
      <View style={styles.titleRow}>
        <Text style={styles.title} numberOfLines={2}>
          {donation.title}
        </Text>
        {showStatus ? <StatusBadge status={displayStatus(donation, now)} /> : null}
      </View>

      <Text style={styles.donor}>{donation.donorName}</Text>
      <Text style={styles.line}>
        {quantityLabel(donation)}  ·  {CATEGORY_LABELS[donation.category]}
      </Text>
      <Text style={styles.line} numberOfLines={1}>
        Pickup: {donation.pickupLocation}
      </Text>

      <View style={styles.footer}>
        {/* Urgent = under 3 hours left: highlighted with the darker orange (readable) on a soft orange */}
        <View style={[styles.timePill, urgent && styles.timePillUrgent]}>
          <Text style={[styles.timeText, urgent && styles.timeTextUrgent]}>{left}</Text>
        </View>
        <Text style={styles.until}>until {formatDateTime(donation.availableUntil)}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  title: { flex: 1, fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  donor: { fontSize: typography.fontSize.md, color: theme.colors.textSecondary },
  line: { fontSize: typography.fontSize.base, color: theme.colors.textPrimary },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.xs },
  timePill: { paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: theme.colors.surfaceSunken },
  timePillUrgent: { backgroundColor: brand.orangeSoft },
  timeText: { fontSize: typography.fontSize.sm, fontWeight: typography.fontWeight.semibold, color: theme.colors.textSecondary },
  timeTextUrgent: { color: brand.orangeDark },
  until: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary },
});
