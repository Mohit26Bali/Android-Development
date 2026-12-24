// One donation in a list. The photo carries the category and the time left; below it: what, who, how much and where.
// Tap it to open the details. Used on Discover and, with `showStatus`, in the donor's own list.
import { StyleSheet, Text, View } from "react-native";

import { Donation } from "../../models/donation";
import { useNow } from "../../hooks/useNow";
import { brand, components, radius, spacing, theme, typography } from "../../theme";
import { CATEGORY_LABELS } from "../../utils/categories";
import { displayStatus, isUrgent, isVeryUrgent, quantityLabel } from "../../utils/donations";
import { formatDateTime, timeLeft } from "../../utils/format";
import { Card } from "../common/Card";
import { PhotoBanner } from "../common/PhotoBanner";
import { Pulse } from "../common/Pulse";
import { StatusBadge } from "../common/StatusBadge";

interface DonationCardProps {
  donation: Donation;
  onPress?: () => void; // left out for a preview that is not tappable
  showStatus?: boolean;
}

export function DonationCard({ donation, onPress, showStatus = false }: DonationCardProps) {
  const now = useNow();
  const left = timeLeft(donation.availableUntil, now);
  const urgent = isUrgent(donation.availableUntil, now);

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${donation.title}, ${quantityLabel(donation)}, from ${donation.donorName}, ${left}`}
      style={styles.card}
    >
      <View>
        <PhotoBanner photoUrl={donation.photoUrl} height={144} />
        <View style={styles.topRow} pointerEvents="none">
          <View style={styles.tag}>
            <Text style={styles.tagText}>{CATEGORY_LABELS[donation.category]}</Text>
          </View>
          {showStatus ? <StatusBadge status={displayStatus(donation, now)} /> : null}
        </View>
        {/* Under 3 hours left: dark orange on soft orange. Under 1 hour it also pulses. */}
        <View style={styles.timeCorner} pointerEvents="none">
          <Pulse active={isVeryUrgent(donation.availableUntil, now)}>
            <View style={[styles.timePill, urgent && styles.timePillUrgent]}>
              <Text style={[styles.timeText, urgent && styles.timeTextUrgent]}>{left}</Text>
            </View>
          </Pulse>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {donation.title}
        </Text>
        <Text style={styles.donor}>Shared by {donation.donorName}</Text>
        <Text style={styles.line}>{quantityLabel(donation)}</Text>
        <Text style={styles.small} numberOfLines={1}>
          Pickup: {donation.pickupLocation}
        </Text>
        <Text style={styles.small}>Until {formatDateTime(donation.availableUntil)}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, gap: 0, overflow: "hidden" },
  topRow: { position: "absolute", top: spacing.sm + 2, left: spacing.sm + 2, right: spacing.sm + 2, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tag: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 1, borderRadius: radius.pill, backgroundColor: brand.forestDark },
  tagText: { fontSize: typography.fontSize.sm, fontWeight: typography.fontWeight.bold, color: "#FFFFFF" },
  timeCorner: { position: "absolute", left: spacing.sm + 2, bottom: spacing.sm + 2 },
  timePill: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 1, borderRadius: radius.pill, backgroundColor: theme.colors.surface },
  timePillUrgent: { backgroundColor: brand.orangeSoft },
  timeText: { fontSize: typography.fontSize.sm, fontWeight: typography.fontWeight.bold, color: theme.colors.textSecondary },
  timeTextUrgent: { color: brand.orangeDark },
  body: { padding: components.card.padding, gap: spacing.xs },
  title: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  donor: { fontSize: typography.fontSize.md, color: theme.colors.textSecondary },
  line: { fontSize: typography.fontSize.base, fontWeight: typography.fontWeight.semibold, color: theme.colors.textPrimary, marginTop: spacing.xs },
  small: { fontSize: typography.fontSize.md, color: theme.colors.textSecondary },
});
