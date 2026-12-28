/**
 * EditBookingForm.tsx: the two things a member can change about a booking: who is coming, and when (layout only).
 *
 * Layer:   screen (a part of EditBookingScreen)
 * Uses:    hooks (useEditBooking, useFacility), components (Stepper, TextField, Button, StatusBanner), MoveBookingSection
 * Used by: screens/EditBookingScreen
 * Why:     "Cancel this booking" is the last section (CancelBookingSection). "Details" (how many people, a note) can be changed until the booking starts and is saved with one button; it says
 *          "Saved." when done. "Move to another time" is the section below. The headcount can never go above the facility's
 *          capacity, so the capacity is read from the facility. Nothing here touches what was paid.
 */
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { StatusBanner } from "@/components/common/StatusBanner";
import { Stepper } from "@/components/common/Stepper";
import { TextField } from "@/components/common/TextField";
import { useEditBooking } from "@/hooks/useEditBooking";
import { useFacility } from "@/hooks/useFacility";
import { Reservation } from "@/models/booking";
import { colors, space, type } from "@/theme";
import { NOTE_MAX } from "@/utils/validators";
import { CancelBookingSection } from "./CancelBookingSection";
import { MoveBookingSection } from "./MoveBookingSection";

export function EditBookingForm({ reservation, onMoved }: { reservation: Reservation; onMoved: () => void }) {
  const { data: facility } = useFacility(reservation.facilityId);
  const capacity = facility?.capacity ?? Math.max(reservation.attendees, 1);
  const edit = useEditBooking(reservation, capacity);

  return (
    <View style={styles.gap}>
      <View style={styles.section}>
        <Text style={styles.heading}>Details</Text>
        <Stepper label="How many people?" value={edit.attendees} min={1} max={capacity} onChange={edit.setAttendees} hint={`Up to ${capacity}`} error={edit.errors.attendees} />
        <TextField label="Note (optional)" value={edit.note} onChangeText={edit.setNote} error={edit.errors.note} maxLength={NOTE_MAX} autoCapitalize="sentences" />
        {edit.saved ? <StatusBanner tone="success" message="Saved." /> : null}
        {edit.formError ? <StatusBanner tone="danger" message={edit.formError} /> : null}
        <Button label="Save details" onPress={() => void edit.submit()} loading={edit.submitting} />
      </View>
      <MoveBookingSection reservation={reservation} onMoved={onMoved} />
      <CancelBookingSection reservation={reservation} onCancelled={onMoved} />
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: space[6] },
  section: { gap: space[3] },
  heading: { ...type.heading, color: colors.text },
});
