// A live preview of the donation being typed, drawn with the real card, so the donor sees what organisations will see.
import { StyleSheet, Text, View } from "react-native";

import { useAuth } from "../../context/AuthContext";
import { useNow } from "../../hooks/useNow";
import { spacing, theme, typography } from "../../theme";
import { DonationFormValues, draftDonation } from "../../utils/donationForm";
import { DonationCard } from "./DonationCard";

export function DonationPreview({ values, photoUri }: { values: DonationFormValues; photoUri: string | null }) {
  const { session } = useAuth();
  const now = useNow();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Preview</Text>
      <Text style={styles.hint}>How organisations will see your donation. Without a photo, organisations see a plain placeholder.</Text>
      <DonationCard donation={draftDonation(values, session?.name ?? "You", now, photoUri)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  title: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  hint: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary, marginBottom: spacing.xs },
});
