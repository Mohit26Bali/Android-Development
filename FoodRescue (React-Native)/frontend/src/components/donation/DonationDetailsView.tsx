// Everything the details screen shows about one donation (the part that does not depend on who is looking).
//
//   title + status badge, who shares it
//   allergen warning (only when the donor wrote one)
//   about this donation: quantity, category, description
//   pickup: where, until when, posted
import { StyleSheet, Text, View } from "react-native";

import { Donation } from "../../models/donation";
import { spacing, theme, typography } from "../../theme";
import { buildAboutRows, buildPickupRows } from "../../utils/donations";
import { Card } from "../common/Card";
import { InfoRow } from "../common/InfoRow";
import { StatusBadge } from "../common/StatusBadge";
import { InlineMessage } from "../feedback/InlineMessage";

export function DonationDetailsView({ donation }: { donation: Donation }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {donation.title}
        </Text>
        <Text style={styles.donor}>Shared by {donation.donorName}</Text>
        <StatusBadge status={donation.status} />
      </View>

      {/* Allergens matter for health, so they get their own highlighted box at the top */}
      {donation.allergenNote ? <InlineMessage kind="warning" message={`Allergens: ${donation.allergenNote}`} /> : null}

      <Card>
        <Text style={styles.sectionTitle}>About this donation</Text>
        {buildAboutRows(donation).map((row) => (
          <InfoRow key={row.label} label={row.label} value={row.value} />
        ))}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Pickup</Text>
        {buildPickupRows(donation).map((row) => (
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
