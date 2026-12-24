// The part of the details screen under the photo: who shares it, allergens, the facts at a glance, about and pickup.
import { StyleSheet, Text, View } from "react-native";

import { useNow } from "../../hooks/useNow";
import { Donation } from "../../models/donation";
import { spacing, theme, typography } from "../../theme";
import { allergenMessage, buildAboutRows, buildFacts, buildPickupRows } from "../../utils/donations";
import { Card } from "../common/Card";
import { InfoRow } from "../common/InfoRow";
import { InlineMessage } from "../feedback/InlineMessage";
import { FactTile } from "./FactTile";

export function DonationDetailsView({ donation }: { donation: Donation }) {
  const now = useNow();
  const allergens = allergenMessage(donation);
  const aboutRows = buildAboutRows(donation).filter((row) => row.label !== "Quantity");

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {donation.title}
        </Text>
        <Text style={styles.donor}>Shared by {donation.donorName}</Text>
      </View>

      {/* Allergens matter for health: always shown. A warning box when the donor wrote one, an explicit "not stated" otherwise */}
      <InlineMessage kind={allergens.kind} message={allergens.message} />

      <View style={styles.facts}>
        {buildFacts(donation, now).map((fact) => (
          <FactTile key={fact.label} fact={fact} />
        ))}
      </View>

      <Card>
        <Text style={styles.sectionTitle}>About this donation</Text>
        {aboutRows.map((row) => (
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
  donor: { fontSize: typography.fontSize.base, color: theme.colors.textSecondary },
  facts: { flexDirection: "row", gap: spacing.sm },
  sectionTitle: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
});
