// "Which organisation are you from?": the list the backend publishes, one tap to choose.
// Shown only when the user signs up as a receiving organisation.
import { StyleSheet, Text, View } from "react-native";

import { useLoad } from "../../hooks/useLoad";
import { getOrganisations } from "../../services/organisationService";
import { semantic, spacing, theme, typography } from "../../theme";
import { Button } from "../common/Button";
import { ChoiceRow } from "../common/ChoiceRow";

interface OrganisationPickerProps {
  selectedId: number | null;
  onSelect: (id: number) => void;
  error?: string;
}

export function OrganisationPicker({ selectedId, onSelect, error }: OrganisationPickerProps) {
  const { data, loading, error: loadError, retry } = useLoad(getOrganisations);

  return (
    <View style={styles.container} accessibilityRole="radiogroup">
      <Text style={styles.label}>Your organisation</Text>

      {loading ? <Text style={styles.note}>Loading organisations...</Text> : null}
      {loadError && !data ? (
        <View style={styles.failed}>
          <Text style={styles.errorText}>{loadError}</Text>
          <Button title="Try again" variant="secondary" onPress={retry} />
        </View>
      ) : null}
      {data && data.length === 0 ? <Text style={styles.note}>No organisations are registered yet.</Text> : null}

      {data?.map((organisation) => (
        <ChoiceRow key={organisation.id} title={organisation.name} subtitle={organisation.organisationType} selected={selectedId === organisation.id} onPress={() => onSelect(organisation.id)} />
      ))}

      {error ? (
        <Text style={styles.errorText} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.semibold, color: theme.colors.textSecondary },
  note: { fontSize: typography.fontSize.base, color: theme.colors.textSecondary },
  failed: { gap: spacing.sm },
  errorText: { fontSize: typography.fontSize.sm, color: semantic.danger.main },
});
