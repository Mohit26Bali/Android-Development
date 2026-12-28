/**
 * BookingSection.tsx: the "Choose a time" part of a facility's page: day strip, free slots, confirm sheet.
 *
 * Layer:   screen (a part of FacilityDetailScreen, kept in its own file so each stays short)
 * Uses:    hooks (useAvailability, useBookingForm, usePurposes, useSettings), components (DateField, TimeField, BookingSheet,
 *          StatusBanner, EmptyState...), utils (words), expo-router (to the My bookings tab)
 * Used by: screens/FacilityDetailScreen
 * Why:     the journey is: pick a day, tap the slot where you want to START, choose how many hours (when the
 *          facility allows more than one), confirm on the sheet, done. The hours offered are the facility's longest
 *          booking, cut short by the next taken hour (utils/bookings.bookableHours). Two outcomes are handled on
 *          purpose. SUCCESS: the sheet closes, a green notice says what was booked and offers "See my bookings",
 *          and the grid reloads (that slot is gone). LOST RACE (409): someone else took the slot a moment ago, so
 *          the sheet closes, a red notice says so in plain words, and the grid reloads, as the design system asks.
 *          The backend is the judge in both cases; this screen only reports.
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { CelebrationModal } from "@/components/booking/CelebrationModal";
import { BookingSheet } from "@/components/booking/BookingSheet";
import { DateField } from "@/components/booking/DateField";
import { TimeField } from "@/components/booking/TimeField";
import { StatusBanner } from "@/components/common/StatusBanner";
import { useAvailability } from "@/hooks/useAvailability";
import { useBookingForm } from "@/hooks/useBookingForm";
import { usePurposes } from "@/hooks/usePurposes";
import { useSettings } from "@/hooks/useSettings";
import { Slot } from "@/models/booking";
import { Facility } from "@/models/facility";
import { colors, space, type } from "@/theme";
import { bookableHours } from "@/utils/bookings";
import { describeHold, formatRupees } from "@/utils/money";
import { formatDateTime, formatTime } from "@/utils/time";

type Notice = { tone: "success" | "info" | "danger"; message: string; action?: string };

export function BookingSection({ facility }: { facility: Facility }) {
  const router = useRouter();
  const availability = useAvailability(facility.id);
  const settings = useSettings();
  const [selected, setSelected] = useState<Slot | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [celebrate, setCelebrate] = useState<Notice | null>(null); // the pop-up "it worked" moment, with the same words as the notice

  // How many back-to-back hours fit from the chosen slot, and where a booking of the chosen length would end.
  const index = selected ? availability.slots.findIndex((s) => s.id === selected.id) : -1;
  const bookable = bookableHours(availability.slots, index, facility.maxHours);
  const { purposes } = usePurposes(facility.id);

  const form = useBookingForm(facility.capacity, selected, bookable, purposes, {
    onBooked: (reservation) => {
      setSelected(null);
      // A priced booking is only HELD until it is paid for; say so, and take the member to where they pay.
      setNotice(reservation.status === "PENDING_PAYMENT"
        ? { tone: "info", message: `Slot held: ${facility.name}, ${formatDateTime(reservation.startAt)} to ${formatTime(reservation.endAt)}. Pay ${formatRupees(reservation.amountPaise)} in My bookings to confirm it.`, action: "Pay now" }
        : { tone: "success", message: `Booked. ${facility.name}, ${formatDateTime(reservation.startAt)} to ${formatTime(reservation.endAt)}.`, action: "See my bookings" });
      setCelebrate({ tone: reservation.status === "PENDING_PAYMENT" ? "info" : "success", message: reservation.status === "PENDING_PAYMENT" ? `${facility.name}, ${formatDateTime(reservation.startAt)}. Pay ${formatRupees(reservation.amountPaise)} in My bookings to confirm it.` : `${facility.name}, ${formatDateTime(reservation.startAt)} to ${formatTime(reservation.endAt)}.` });
      availability.reload(); // that slot is no longer free
    },
    onConflict: (message) => {
      setSelected(null);
      setNotice({ tone: "danger", message });
      availability.reload(); // show what is still free
    },
  });

  function renderSlots() {
    if (availability.loading) return <Text style={styles.quiet}>Loading free times...</Text>;
    if (availability.error) return <StatusBanner tone="danger" message={availability.error} actionLabel="Try again" onAction={availability.reload} />;
    return <TimeField slots={availability.slots} selectedId={selected?.id ?? null} onSelect={setSelected} delayMs={300} emptyText="No free times this day" />;
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Choose a time</Text>
      {notice ? (
        <StatusBanner
          tone={notice.tone}
          message={notice.message}
          actionLabel={notice.action}
          onAction={notice.action ? () => router.navigate("/bookings") : undefined}
        />
      ) : null}
      <DateField
        value={availability.selectedDate}
        min={availability.minDate}
        max={availability.maxDate}
        onChange={(key) => {
          setNotice(null);
          availability.selectDate(key);
        }}
      />
      {renderSlots()}
      <CelebrationModal
        visible={celebrate !== null}
        art="booked"
        title={celebrate?.tone === "info" ? "Slot held!" : "You're booked!"}
        message={celebrate?.message ?? ""}
        actionLabel={celebrate?.tone === "info" ? "Pay now" : "See my bookings"}
        onAction={() => {
          setCelebrate(null);
          router.navigate("/bookings");
        }}
        onClose={() => setCelebrate(null)}
      />
      <BookingSheet
        slot={selected}
        facilityName={facility.name}
        capacity={facility.capacity}
        hours={form.values.hours}
        maxHours={form.maxHours}
        purposes={purposes}
        totalPaise={facility.pricePerHourPaise * form.values.hours}
        holdText={settings.data?.paymentsEnabled ? describeHold(settings.data.paymentHoldSeconds) : null}
        purposeId={form.values.purposeId}
        endAt={(index >= 0 ? availability.slots[index + form.values.hours - 1]?.endAt : undefined) ?? selected?.endAt ?? ""}
        cutoffHours={settings.data?.cancellationCutoffHours ?? null}
        attendees={form.values.attendees}
        note={form.values.note}
        errors={form.errors}
        formError={form.formError}
        submitting={form.submitting}
        onAttendeesChange={form.setAttendees}
        onHoursChange={form.setHours}
        onPurposeChange={form.setPurposeId}
        onNoteChange={form.setNote}
        onConfirm={form.submit}
        onClose={() => setSelected(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[3] },
  heading: { ...type.heading, color: colors.text },
  quiet: { ...type.body, color: colors.textMuted },
});
