/**
 * AdminSlotsScreen.tsx: a facility's slots, one day at a time: what is free, booked, blocked or closed (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useAdminSlots, components (DateField, AdminSlotRow, EmptyState, RowSkeleton, StatusBanner, Button,
 *          BackButton, ScreenFrame), utils/adminSlots (the summary line), expo-router
 * Used by: app/(app)/admin/slots/[id].tsx, the route "/admin/slots/3"; opened from a facility's edit form
 * Why:     members only ever see free hours, so this is where the administrator sees the whole picture of a day, including
 *          who holds each booked hour. Slots are made automatically (on creating a facility, and by an hourly top-up), so an
 *          empty day is unusual: when there is one, the screen says so and offers "Make slots for this day". "Make the next
 *          N days" is there for after the opening hours were changed. Both are safe to repeat.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { AdminSlotRow } from "@/components/admin/AdminSlotRow";
import { DateField } from "@/components/booking/DateField";
import { BackButton } from "@/components/common/BackButton";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { StatusBanner } from "@/components/common/StatusBanner";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { useAdminSlots } from "@/hooks/useAdminSlots";
import { colors, space, type } from "@/theme";
import { slotSummary } from "@/utils/adminSlots";
import { dateKeyOf, formatDay } from "@/utils/time";

export function AdminSlotsScreen() {
  const router = useRouter();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const view = useAdminSlots(Number(id));
  const empty = !view.loading && !view.error && view.slots.length === 0;

  function renderBody() {
    if (view.loading) return <RowSkeleton />;
    if (view.error) return <EmptyState illustration="offline" title="We could not load the slots" message={view.error} actionLabel="Try again" onAction={view.reload} />;
    if (empty) return <Text style={styles.empty}>This day has no slots, so nobody can book it. Make them below.</Text>;
    return view.slots.map((slot) => <AdminSlotRow key={slot.id} slot={slot} />);
  }

  return (
    <ScreenFrame edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BackButton onPress={() => router.back()} />
        <View>
          <Text style={styles.title}>Slots</Text>
          {name ? <Text style={styles.subtitle}>{name}</Text> : null}
        </View>
        <DateField value={view.selectedDate} min={view.minDate} max={view.maxDate} onChange={view.selectDate} />
        <Text style={styles.summary}>{formatDay(view.selectedDate)}: {view.loading ? "loading..." : slotSummary(view.slots)}</Text>
        {view.notice ? <StatusBanner tone={view.notice.tone} message={view.notice.message} actionLabel="Dismiss" onAction={view.clearNotice} /> : null}
        {renderBody()}
        <Button label="Make slots for this day" variant={empty ? "primary" : "secondary"} onPress={() => void view.make(view.selectedDate, 1)} loading={view.making} />
        <Button label={`Make the next ${view.daysAhead} days`} variant="secondary" onPress={() => void view.make(dateKeyOf(Date.now()), view.daysAhead)} disabled={view.making} />
        <Text style={styles.hint}>Slots are made automatically when a facility is added, and topped up every hour. Making slots again never creates copies.</Text>
      </ScrollView>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6], gap: space[3] },
  title: { ...type.display, color: colors.text },
  subtitle: { ...type.subtitle, color: colors.textMuted },
  summary: { ...type.label, color: colors.text },
  empty: { ...type.body, color: colors.textMuted },
  hint: { ...type.bodySmall, color: colors.textMuted },
});
