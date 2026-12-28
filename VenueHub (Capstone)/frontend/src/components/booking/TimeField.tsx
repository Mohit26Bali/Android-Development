/**
 * TimeField.tsx: "Time: Choose a time · 12 free" as one tappable field that opens the free start times in a sheet.
 *
 * Layer:   component (it keeps only "is the sheet open"; which time is chosen is the caller's)
 * Uses:    BottomSheet, SlotGrid, Icon, theme, utils/time
 * Used by: BookingSection (choose a start), MoveBookingSection (choose a new start)
 * Why:     the same idea as the date: a short field that says what is chosen, and a pop-up for choosing, instead of a grid of
 *          chips that fills the page. The field says how many times are free ("12 free") so the person knows before opening
 *          it. Choosing a time closes the sheet. For booking, the next sheet (confirm) opens a moment later, after this one
 *          has slid away, so two panels never fight for the screen (`delayMs`).
 */
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { BottomSheet } from "@/components/common/BottomSheet";
import { Icon } from "@/components/common/Icon";
import { Slot } from "@/models/booking";
import { colors, pressedBackground, radius, ripple, space, TOUCH_MIN, type } from "@/theme";
import { formatTime } from "@/utils/time";
import { SlotGrid } from "./SlotGrid";

interface TimeFieldProps {
  label?: string;
  /** The start times to choose from (already limited to the ones that fit). */
  slots: Slot[];
  selectedId: number | null;
  loading?: boolean;
  /** Called with the chosen start, after the sheet has closed (and after `delayMs`). */
  onSelect: (slot: Slot) => void;
  delayMs?: number;
  /** What to say when there is nothing to choose. */
  emptyText?: string;
}

export function TimeField({ label = "Time", slots, selectedId, loading = false, onSelect, delayMs = 0, emptyText = "No free times" }: TimeFieldProps) {
  const [open, setOpen] = useState(false);
  const chosen = slots.find((s) => s.id === selectedId) ?? null;
  const unavailable = !loading && slots.length === 0;
  const value = loading ? "Loading free times..." : unavailable ? emptyText : chosen ? formatTime(chosen.startAt) : `Choose a time · ${slots.length} free`;

  function choose(slot: Slot) {
    setOpen(false);
    if (delayMs > 0) setTimeout(() => onSelect(slot), delayMs);
    else onSelect(slot);
  }

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}. Opens the free times`}
        accessibilityState={{ disabled: loading || unavailable }}
        disabled={loading || unavailable}
        onPress={() => setOpen(true)}
        android_ripple={ripple}
        style={({ pressed }) => [styles.field, (loading || unavailable) && styles.off, pressed && styles.pressed]}
      >
        <Icon name="clock" size={22} color={colors.primary} />
        <Text style={[styles.value, !chosen && styles.placeholder]}>{value}</Text>
        <Icon name="chevron-right" size={20} color={colors.textMuted} />
      </Pressable>

      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Choose a start time</Text>
          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            <SlotGrid slots={slots} selectedId={selectedId} onSelect={choose} />
          </ScrollView>
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[2] },
  label: { ...type.label, color: colors.text },
  field: { flexDirection: "row", alignItems: "center", gap: space[3], minHeight: TOUCH_MIN, paddingHorizontal: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.surface },
  off: { opacity: 0.55 },
  pressed: { backgroundColor: pressedBackground },
  value: { ...type.body, color: colors.text, flex: 1 },
  placeholder: { color: colors.textMuted },
  sheet: { padding: space[4], paddingBottom: space[6], gap: space[3], maxHeight: 520 },
  title: { ...type.heading, color: colors.text },
  list: { flexGrow: 0 },
});
