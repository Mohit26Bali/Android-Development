/**
 * PurposeEditScreen.tsx: the purpose form: add a purpose, or change one (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/usePurposeEditor, components (TextField, ChoiceChips, Stepper, SwitchRow, Button, StatusBanner, BackButton,
 *          EmptyState, RowSkeleton, ScreenContainer), expo-router
 * Used by: app/(app)/admin/purpose/[id].tsx, the route "/admin/purpose/2" ("/admin/purpose/new" for a new one)
 * Why:     a name, where it applies (any facility, or one kind so a wedding is never offered for a court), and the
 *          longest booking for it. Switching it off hides it from members without touching bookings already made.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { BackButton } from "@/components/common/BackButton";
import { Button } from "@/components/common/Button";
import { ChoiceChips } from "@/components/common/ChoiceChips";
import { EmptyState } from "@/components/common/EmptyState";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { StatusBanner } from "@/components/common/StatusBanner";
import { Stepper } from "@/components/common/Stepper";
import { SwitchRow } from "@/components/common/SwitchRow";
import { TextField } from "@/components/common/TextField";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { usePurposeEditor } from "@/hooks/usePurposeEditor";
import { FacilityType } from "@/models/facility";
import { colors, space, type } from "@/theme";
import { facilityTypeLabel } from "@/utils/facilities";

type Where = FacilityType | "ANY";
const WHERE: { key: Where; label: string }[] = [{ key: "ANY", label: "Any facility" }, ...(["COURT", "ROOM", "HALL"] as const).map((key) => ({ key, label: facilityTypeLabel(key) }))];

export function PurposeEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const purposeId = id === "new" ? null : Number(id);
  const form = usePurposeEditor(purposeId, () => router.back());
  const hours = Number(form.values.maxHours) || 1;

  if (form.loading) return <ScreenContainer><RowSkeleton /></ScreenContainer>;
  if (form.loadError) {
    return <ScreenContainer><EmptyState illustration="offline" title="We could not open this purpose" message={form.loadError} actionLabel="Go back" onAction={() => router.back()} /></ScreenContainer>;
  }

  return (
    <ScreenContainer>
      <BackButton onPress={() => router.back()} />
      <Text style={styles.title}>{purposeId === null ? "Add a purpose" : "Edit purpose"}</Text>

      <TextField label="Name" value={form.values.name} onChangeText={(t) => form.setField("name", t)} error={form.errors.name} autoCapitalize="sentences" maxLength={60} />
      <View style={styles.group}>
        <Text style={styles.label}>Offered for</Text>
        <ChoiceChips options={WHERE} selected={form.values.facilityType ?? "ANY"} onSelect={(key) => form.setField("facilityType", key === "ANY" ? null : key)} />
      </View>
      <Stepper label="Longest booking (hours)" value={hours} min={1} max={12} onChange={(v) => form.setField("maxHours", String(v))} hint="Never more than the facility allows" error={form.errors.maxHours} />
      {purposeId !== null ? (
        <SwitchRow label="Offer to members" description={form.values.active ? "Members can choose it" : "Hidden from members; old bookings keep the label"} value={form.values.active} onChange={(v) => form.setField("active", v)} />
      ) : null}

      {form.formError ? <StatusBanner tone="danger" message={form.formError} /> : null}
      <Button label={purposeId === null ? "Add purpose" : "Save changes"} onPress={() => void form.submit()} loading={form.submitting} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { ...type.display, color: colors.text },
  group: { gap: space[2] },
  label: { ...type.label, color: colors.text },
});
