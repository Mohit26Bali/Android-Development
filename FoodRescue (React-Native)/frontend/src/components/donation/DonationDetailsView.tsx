// Everything the details screen shows about one donation (the part that does not depend on who is looking).
//
//   title + status badge, who shares it
//   allergen warning (only when the donor wrote one)
//   about this donation: quantity, category, description
//   pickup: where, until when, posted
import { StyleSheet, Text, View } from "react-native";

import { Donation } from "../../models/donation";
import { spacing, theme, typography } from "../../theme";
import { useNow } from "../../hooks/useNow";
import { allergenMessage, buildAboutRows, buildPickupRows, displayStatus } from "../../utils/donations";
import { Card } from "../common/Card";
import { InfoRow } from "../common/InfoRow";
import { StatusBadge } from "../common/StatusBadge";
import { InlineMessage } from "../feedback/InlineMessage";

export function DonationDetailsView({ donation }: { donation: Donation }) {
  const now = useNow();
  const allergens = allergenMessage(donation);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {donation.title}
        </Text>
        <Text style={styles.donor}>Shared by {donation.donorName}</Text>
        <StatusBadge status={displayStatus(donation, now)} />
      </View>

      {/* Allergens matter for health: always shown. A warning box when the donor wrote one, an explicit "not stated" otherwise (a blank space could be read as "no allergens") */}
      <InlineMessage kind={allergens.kind} message={allergens.message} />

      <Card>
        <Text style={styles.sectionTitle}>About this donation</Text>
        {buildAboutRows(donation).map((row) => (
          <InfoRow key={row.label} label={row.label} value={row.value} />
        ))}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Pickup</Text>
        {buildPickupRows(donation, now).map((row) => (
          <InfoRow key={row.label} label={row.label} value={row.value} />
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.base },
  header: { gap: spacing.xs },
  title: { fontSize: typography.fontSize["2xl"], fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  donor: { fontSize: typography.fontSize.base, color: theme.colors.textSecondary, marginBottom: spacing.xs },
  sectionTitle: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
});
