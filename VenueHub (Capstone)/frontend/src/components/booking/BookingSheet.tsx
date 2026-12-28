/**
 * BookingSheet.tsx: the "Confirm booking" sheet that slides up after a slot is tapped.
 *
 * Layer:   component (it draws; the logic comes from useBookingForm through props). The sliding panel itself is BottomSheet.
 * Uses:    BottomSheet, Stepper, ChoiceChips, TextField, Button, TextLink, StatusBanner, models/booking, utils, theme
 * Used by: BookingSection
 * Why:     the design system's reading order: date and time first (the time is the whole range, so a 2-hour booking
 *          reads "10:00 to 12:00"), then the facility, then the cancellation deadline,
 *          then the one button. The deadline is the server's real cutoff, so nobody is surprised later. The button
 *          is disabled while the request runs, so a double tap cannot book twice. "What is it for?" comes before the
 *          hours because the purpose decides how many hours are allowed (it is asked only if the facility has purposes).
 */
import { useRef } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { BottomSheet } from "@/components/common/BottomSheet";
import { Button } from "@/components/common/Button";
import { ChoiceChips } from "@/components/common/ChoiceChips";
import { StatusBanner } from "@/components/common/StatusBanner";
import { Stepper } from "@/components/common/Stepper";
import { TextField } from "@/components/common/TextField";
import { TextLink } from "@/components/common/TextLink";
import { Purpose, Slot } from "@/models/booking";
import { colors, radius, space, type } from "@/theme";
import { hoursWord } from "@/utils/bookings";
import { formatRupees } from "@/utils/money";
import { NOTE_MAX } from "@/utils/validators";
import { formatDay, formatRange, dateKeyOf, parseInstant } from "@/utils/time";

interface BookingSheetProps {
  slot: Slot | null;
  facilityName: string;
  capacity: number;
  /** How many hours the person chose, how many fit from this start, and where the booking would end. */
  hours: number;
  maxHours: number;
  endAt: string;
  /** What the booking can be for here (empty: no question is asked), and which one is chosen. */
  purposes: Purpose[];
  purposeId: number | null;
  /** What the booking costs in paise (0 = free), and, if it must be paid for, how long the slot is held meanwhile (null = no payment step). */
  totalPaise: number;
  holdText: string | null;
  /** The server's cancellation cutoff in hours, or null if it could not be loaded (the line is then left out). */
  cutoffHours: number | null;
  attendees: number;
  note: string;
  errors: { attendees?: string; hours?: string; purposeId?: string; note?: string };
  formError: string | null;
  submitting: boolean;
  onAttendeesChange: (value: number) => void;
  onHoursChange: (value: number) => void;
  onPurposeChange: (id: number) => void;
  onNoteChange: (value: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export function BookingSheet(props: BookingSheetProps) {
  // Remember the last slot, so the content stays on screen while the sheet slides away instead of going blank.
  const last = useRef<Slot | null>(props.slot);
  if (props.slot) last.current = props.slot;
  const shown = last.current;
  return (
    <BottomSheet visible={props.slot !== null} onClose={props.onClose}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {shown ? <Details {...props} slot={shown} /> : null}
      </ScrollView>
    </BottomSheet>
  );
}

// The sheet's contents, drawn only when a slot is chosen.
function Details(props: BookingSheetProps & { slot: Slot }) {
  const { slot } = props;
  const day = formatDay(dateKeyOf(parseInstant(slot.startAt)));
  return (
    <>
      <Text style={styles.title}>Confirm booking</Text>
      <View style={styles.summary}>
        <Text style={styles.when}>{day}</Text>
        <Text style={styles.time}>{formatRange(slot.startAt, props.endAt)}</Text>
        <Text style={styles.where}>{props.facilityName}</Text>
        {props.totalPaise > 0 ? <Text style={styles.total}>Total {formatRupees(props.totalPaise)}</Text> : null}
      </View>
      {props.totalPaise > 0 && props.holdText ? (
        <Text style={styles.deadline}>Your slot is held for {props.holdText} while you pay. If you do not pay in time, it is released.</Text>
      ) : null}
      {props.cutoffHours !== null ? (
        <Text style={styles.deadline}>Free cancellation until {props.cutoffHours} hours before the slot starts.</Text>
      ) : null}
      {props.purposes.length > 0 ? (
        <View style={styles.purpose}>
          <Text style={styles.label}>What is it for?</Text>
          <ChoiceChips options={props.purposes.map((p) => ({ key: p.id, label: p.name }))} selected={props.purposeId} onSelect={props.onPurposeChange} />
          {props.errors.purposeId ? <Text style={styles.error}>{props.errors.purposeId}</Text> : null}
        </View>
      ) : null}
      {props.maxHours > 1 ? (
        <Stepper label="How many hours?" value={props.hours} min={1} max={props.maxHours} onChange={props.onHoursChange} hint={`Up to ${props.maxHours} from this time`} error={props.errors.hours} />
      ) : null}
      <Stepper label="How many people?" value={props.attendees} min={1} max={props.capacity} onChange={props.onAttendeesChange} hint={`Up to ${props.capacity}`} error={props.errors.attendees} />
      <TextField label="Note (optional)" value={props.note} onChangeText={props.onNoteChange} error={props.errors.note} maxLength={NOTE_MAX} autoCapitalize="sentences" />
      {props.formError ? <StatusBanner tone="danger" message={props.formError} /> : null}
      <Button label={props.totalPaise > 0 && props.holdText ? `Continue to pay ${formatRupees(props.totalPaise)}` : props.hours === 1 ? "Book slot" : `Book ${hoursWord(props.hours)}`} onPress={props.onConfirm} loading={props.submitting} />
      <TextLink label="Not now" onPress={props.onClose} disabled={props.submitting} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6], gap: space[4] },
  title: { ...type.heading, color: colors.text },
  summary: { gap: 2, padding: space[3], borderRadius: radius.md, backgroundColor: colors.primaryTint },
  when: { ...type.subtitle, color: colors.text },
  time: { ...type.display, color: colors.primary },
  where: { ...type.body, color: colors.text },
  total: { ...type.heading, color: colors.text, marginTop: space[1] },
  purpose: { gap: space[2] },
  label: { ...type.label, color: colors.text },
  error: { ...type.bodySmall, color: colors.danger },
  deadline: { ...type.bodySmall, color: colors.textMuted },
});
