/**
 * FacilityEditScreen.tsx: the administrator's facility form: add a facility, or change one (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useFacilityEditor, hooks/useFacilityPhoto, components (PhotoSection, TextField, ChoiceChips, SwitchRow, Button, StatusBanner, BackButton,
 *          EmptyState, RowSkeleton, ScreenContainer), expo-router (the id in the address, going back)
 * Used by: app/(app)/admin/facility/[id].tsx, the route "/admin/facility/3" ("/admin/facility/new" for a new one)
 * Why:     one form for both jobs. The price is typed in rupees and sent as paise. The three numbers (people, longest
 *          booking, price) and the two times are text boxes with their own hints, and a problem appears in words under
 *          the box it belongs to. Changes apply to NEW bookings only; the sentence under the title says so, because an
 *          administrator would otherwise wonder what happens to bookings already made. When changing an existing facility
 *          the form also has its photo (saved the moment one is chosen) and a way to look at its slots.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { GalleryEditor } from "@/components/admin/GalleryEditor";
import { PhotoSection } from "@/components/admin/PhotoSection";
import { BackButton } from "@/components/common/BackButton";
import { Button } from "@/components/common/Button";
import { ChoiceChips } from "@/components/common/ChoiceChips";
import { EmptyState } from "@/components/common/EmptyState";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { StatusBanner } from "@/components/common/StatusBanner";
import { SwitchRow } from "@/components/common/SwitchRow";
import { TextField } from "@/components/common/TextField";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { useFacilityEditor } from "@/hooks/useFacilityEditor";
import { useFacilityPhoto } from "@/hooks/useFacilityPhoto";
import { useGalleryEditor } from "@/hooks/useGalleryEditor";
import { FacilityType } from "@/models/facility";
import { colors, space, type } from "@/theme";
import { facilityTypeLabel } from "@/utils/facilities";

const TYPES: { key: FacilityType; label: string }[] = (["COURT", "ROOM", "HALL"] as const).map((key) => ({ key, label: facilityTypeLabel(key) }));

export function FacilityEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const facilityId = id === "new" ? null : Number(id);
  const form = useFacilityEditor(facilityId, () => router.back());
  const photo = useFacilityPhoto(facilityId, form.photoUri);
  const galleryEditor = useGalleryEditor(facilityId);

  if (form.loading) return <ScreenContainer><RowSkeleton /></ScreenContainer>;
  if (form.loadError) {
    return <ScreenContainer><EmptyState illustration="offline" title="We could not open this facility" message={form.loadError} actionLabel="Go back" onAction={() => router.back()} /></ScreenContainer>;
  }

  return (
    <ScreenContainer>
      <BackButton onPress={() => router.back()} />
      <View style={styles.header}>
        <Text style={styles.title}>{facilityId === null ? "Add a facility" : "Edit facility"}</Text>
        <Text style={styles.subtitle}>Changes apply to new bookings. Bookings already made keep their price and time.</Text>
      </View>

      <TextField label="Name" value={form.values.name} onChangeText={(t) => form.setField("name", t)} error={form.errors.name} autoCapitalize="words" maxLength={100} />
      <View style={styles.group}>
        <Text style={styles.label}>Kind of facility</Text>
        <ChoiceChips options={TYPES} selected={form.values.type} onSelect={(key) => form.setField("type", key)} />
      </View>
      <TextField label="Description" value={form.values.description} onChangeText={(t) => form.setField("description", t)} error={form.errors.description} multiline maxLength={500} autoCapitalize="sentences" />
      <TextField label="Where it is" value={form.values.location} onChangeText={(t) => form.setField("location", t)} error={form.errors.location} maxLength={150} autoCapitalize="words" />
      <TextField label="Most people" value={form.values.capacity} onChangeText={(t) => form.setField("capacity", t.replace(/\D/g, ""))} error={form.errors.capacity} keyboardType="number-pad" maxLength={3} />
      <TextField label="Price per hour" prefix="₹" value={form.values.price} onChangeText={(t) => form.setField("price", t.replace(/[^\d.,]/g, ""))} error={form.errors.price} keyboardType="decimal-pad" />
      <TextField label="Longest booking (hours)" value={form.values.maxHours} onChangeText={(t) => form.setField("maxHours", t.replace(/\D/g, ""))} error={form.errors.maxHours} keyboardType="number-pad" maxLength={2} />
      <TextField label="Opens at (24-hour)" value={form.values.openingTime} onChangeText={(t) => form.setField("openingTime", t)} error={form.errors.openingTime} keyboardType="numbers-and-punctuation" maxLength={5} />
      <TextField label="Closes at (24-hour)" value={form.values.closingTime} onChangeText={(t) => form.setField("closingTime", t)} error={form.errors.closingTime} keyboardType="numbers-and-punctuation" maxLength={5} />
      <PhotoSection
        name={form.values.name}
        type={form.values.type}
        photoUri={photo.photoUri}
        canUpload={facilityId !== null}
        uploading={photo.uploading}
        saved={photo.saved}
        error={photo.error}
        onChoose={() => void photo.choose()}
        onTake={() => void photo.take()}
      />
      {facilityId !== null ? <GalleryEditor extras={galleryEditor.extras} busyId={galleryEditor.busyId} error={galleryEditor.error} onChoose={galleryEditor.choose} onTake={galleryEditor.take} onRemove={galleryEditor.remove} /> : null}
      <TextField label="House rules" value={form.values.rules} onChangeText={(t) => form.setField("rules", t)} error={form.errors.rules} multiline maxLength={500} autoCapitalize="sentences" />
      {facilityId !== null ? (
        <SwitchRow label="Offer to members" description={form.values.active ? "Members can see and book it" : "Hidden from members"} value={form.values.active} onChange={(v) => form.setField("active", v)} />
      ) : null}

      {facilityId !== null ? (
        <Button label="Look at its slots" variant="secondary" onPress={() => router.push({ pathname: "/admin/slots/[id]", params: { id: String(facilityId), name: form.values.name } })} />
      ) : null}
      {form.formError ? <StatusBanner tone="danger" message={form.formError} /> : null}
      <Button label={facilityId === null ? "Add facility" : "Save changes"} onPress={() => void form.submit()} loading={form.submitting} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: space[1] },
  title: { ...type.display, color: colors.text },
  subtitle: { ...type.body, color: colors.textMuted },
  group: { gap: space[2] },
  label: { ...type.label, color: colors.text },
});
