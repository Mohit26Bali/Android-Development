// Shown right after a successful reservation: the reference to quote at pickup and how to collect.
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { FadeInView } from "../components/common/FadeInView";
import { InfoRow } from "../components/common/InfoRow";
import { StatusBadge } from "../components/common/StatusBadge";
import { InlineMessage } from "../components/feedback/InlineMessage";
import { SuccessBadge } from "../components/reservation/SuccessBadge";
import { AppStackParamList } from "../navigation/types";
import { brand, spacing, theme, typography } from "../theme";
import { CATEGORY_LABELS } from "../utils/categories";
import { quantityLabel } from "../utils/donations";
import { formatDateTime } from "../utils/format";

type Props = NativeStackScreenProps<AppStackParamList, "ReservationConfirmation">;

export function ReservationConfirmationScreen({ route, navigation }: Props) {
  const { reservation } = route.params;
  const { donation } = reservation;
  const insets = useSafeAreaInsets(); // keeps the last button clear of the Android navigation buttons

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: spacing.base + insets.bottom }]}>
      <View style={styles.hero}>
        <SuccessBadge />
        <FadeInView index={1} style={styles.heroText}>
          <Text style={styles.title} accessibilityRole="header">
            Reservation confirmed
          </Text>
          <Text style={styles.subtitle}>Show this reference when you collect the food.</Text>
        </FadeInView>
      </View>

      <FadeInView index={2}>
        <Card>
          <Text style={styles.referenceLabel}>Reference</Text>
          <Text style={styles.reference} accessibilityLabel={`Reference ${reservation.reference}`}>
            {reservation.reference}
          </Text>
          <StatusBadge status={reservation.status} />
        </Card>
      </FadeInView>

      <FadeInView index={3}>
        <InlineMessage kind="success" message={reservation.pickupInstructions} />
      </FadeInView>

      <FadeInView index={4}>
        <Card>
          <InfoRow label="Food" value={donation.title} />
          <InfoRow label="Quantity" value={`${quantityLabel(donation)} (${CATEGORY_LABELS[donation.category]})`} />
          <InfoRow label="Shared by" value={donation.donorName} />
          <InfoRow label="Pickup location" value={donation.pickupLocation} />
          <InfoRow label="Collect before" value={formatDateTime(donation.availableUntil)} />
          {reservation.pickupNote ? <InfoRow label="Your note" value={reservation.pickupNote} /> : null}
        </Card>
      </FadeInView>

      <FadeInView index={5} style={styles.buttons}>
        <Button title="View my reservations" size="lg" onPress={() => navigation.navigate("Tabs", { screen: "MyReservations" })} />
        <Button title="Back to discover" variant="secondary" onPress={() => navigation.navigate("Tabs", { screen: "Discover" })} />
      </FadeInView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: spacing.base, gap: spacing.base },
  hero: { alignItems: "center", gap: spacing.xs },
  heroText: { alignItems: "center", gap: spacing.sm },
  title: { fontSize: typography.fontSize["2xl"], fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary, textAlign: "center" },
  subtitle: { fontSize: typography.fontSize.base, color: theme.colors.textSecondary, textAlign: "center" },
  referenceLabel: { fontSize: typography.fontSize.sm, fontWeight: typography.fontWeight.semibold, color: theme.colors.textSecondary },
  reference: { fontSize: typography.fontSize["4xl"], fontWeight: typography.fontWeight.extrabold, letterSpacing: 2, color: brand.forestDark },
  buttons: { gap: spacing.base },
});
