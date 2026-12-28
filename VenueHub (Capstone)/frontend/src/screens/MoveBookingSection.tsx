/**
 * MoveBookingSection.tsx: "Move to another time": pick a day and a new start, keeping the booking's length.
 *
 * Layer:   screen (a part of EditBookingScreen, in its own file so each stays short)
 * Uses:    hooks (useMoveBooking, useSettings), components (DateField, TimeField, Button, StatusBanner), utils (time, bookings)
 * Used by: screens/EditBookingForm
 * Why:     the journey mirrors booking: a day strip, then the free STARTS (only those with room for the whole booking), then a
 *          summary and one button. Moving closes a set number of hours before the booking starts (the same cutoff as
 *          cancelling, read from the server), so after that the section just says so instead of offering controls that
 *          would fail. The price does not change: it stays what the booking was made at.
 */
import { StyleSheet, Text, View } from "react-native";

import { DateField } from "@/components/booking/DateField";
import { TimeField } from "@/components/booking/TimeField";
import { Button } from "@/components/common/Button";
import { StatusBanner } from "@/components/common/StatusBanner";
import { useMoveBooking } from "@/hooks/useMoveBooking";
import { useSettings } from "@/hooks/useSettings";
import { Reservation } from "@/models/booking";
import { colors, radius, space, type } from "@/theme";
import { canCancel, hoursWord } from "@/utils/bookings";
import { dateKeyOf, formatDateTime, formatDay, formatTime, parseInstant } from "@/utils/time";

export function MoveBookingSection({ reservation, onMoved }: { reservation: Reservation; onMoved: () => void }) {
  const move = useMoveBooking(reservation, onMoved);
  const settings = useSettings();
  const open = canCancel(reservation, Date.now()); // moving and cancelling share one cutoff

  if (!open) {
    return (
      <View style={styles.section}>
        <Text style={styles.heading}>Move to another time</Text>
        <Text style={styles.quiet}>Moving closed {reservation.cancelBy ? `at ${formatDateTime(reservation.cancelBy)}` : "before the start"}. You can still change who is coming above.</Text>
      </View>
    );
  }

  function renderOptions() {
    if (move.loading) return <Text style={styles.quiet}>Loading free times...</Text>;
    if (move.loadError) return <StatusBanner tone="danger" message={move.loadError} actionLabel="Try again" onAction={move.reload} />;
    if (move.options.length === 0) return <Text style={styles.quiet}>No start time on this day has {hoursWord(reservation.hours)} free in a row. Try another day.</Text>;
    return <TimeField label="New start time" slots={move.options} selectedId={move.selected?.id ?? null} onSelect={move.select} />;
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Move to another time</Text>
      <Text style={styles.quiet}>
        It keeps its length ({hoursWord(reservation.hours)}) and its price. Moving closes {settings.data?.cancellationCutoffHours ?? "a few"} hours before it starts.
      </Text>
      <DateField value={move.selectedDate} min={move.minDate} max={move.maxDate} onChange={move.selectDate} />
      {renderOptions()}
      {move.selected ? (
        <View style={styles.summary}>
          <Text style={styles.summaryLabel}>New time</Text>
          <Text style={styles.summaryDay}>{formatDay(dateKeyOf(parseInstant(move.selected.startAt)))}</Text>
          <Text style={styles.summaryTime}>{formatTime(move.selected.startAt)} to {formatTime(move.endAt)}</Text>
        </View>
      ) : null}
      {move.error ? <StatusBanner tone="danger" message={move.error} /> : null}
      <Button label="Move booking" onPress={() => void move.move()} loading={move.moving} disabled={move.selected === null} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[3] },
  heading: { ...type.heading, color: colors.text },
  quiet: { ...type.body, color: colors.textMuted },
  summary: { gap: 2, padding: space[3], borderRadius: radius.md, backgroundColor: colors.primaryTint },
  summaryLabel: { ...type.caption, color: colors.textMuted },
  summaryDay: { ...type.subtitle, color: colors.text },
  summaryTime: { ...type.heading, color: colors.primary },
});
