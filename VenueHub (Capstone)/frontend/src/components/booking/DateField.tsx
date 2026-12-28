/**
 * DateField.tsx: "Date: Tue 29 Dec" as one tappable field that opens a calendar in a sheet.
 *
 * Layer:   component (it keeps only "is the calendar open" and "which month is showing"; the date itself is the caller's)
 * Uses:    BottomSheet, CalendarGrid, Icon, theme, utils/calendar, utils/time
 * Used by: BookingSection, MoveBookingSection, BlockFormCard, AdminSlotsScreen
 * Why:     a month calendar is what people expect when choosing a day, and it scales to two months where a row of day
 *          chips would be a long scroll. Tapping a day chooses it and closes the sheet at once. The field says "Today" or
 *          "Tomorrow" in words when it is one, and the sheet tells how far ahead booking goes ("up to Sat 27 Feb"), so
 *          nobody wonders why later days are greyed.
 */
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BottomSheet } from "@/components/common/BottomSheet";
import { Icon } from "@/components/common/Icon";
import { colors, pressedBackground, radius, ripple, space, TOUCH_MIN, type } from "@/theme";
import { monthKeyOf } from "@/utils/calendar";
import { addDays, dateKeyOf, formatDay } from "@/utils/time";
import { CalendarGrid } from "./CalendarGrid";

interface DateFieldProps {
  label?: string;
  /** The chosen day, "2026-12-29". */
  value: string;
  /** The first and last day that can be chosen. */
  min: string;
  max: string;
  onChange: (dateKey: string) => void;
}

export function DateField({ label = "Date", value, min, max, onChange }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(monthKeyOf(value));
  const today = dateKeyOf(Date.now());

  // Each time the calendar opens (or the day changes elsewhere) it shows the chosen day's month.
  useEffect(() => setMonth(monthKeyOf(value)), [value, open]);

  const words = value === today ? " · Today" : value === addDays(today, 1) ? " · Tomorrow" : "";

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatDay(value)}${words}. Opens a calendar`}
        onPress={() => setOpen(true)}
        android_ripple={ripple}
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}
      >
        <Icon name="calendar-days" size={22} color={colors.primary} />
        <Text style={styles.value}>{formatDay(value)}{words}</Text>
        <Icon name="chevron-right" size={20} color={colors.textMuted} />
      </Pressable>

      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Choose a date</Text>
          <CalendarGrid
            month={month}
            selected={value}
            min={min}
            max={max}
            today={today}
            onSelect={(key) => {
              onChange(key);
              setOpen(false);
            }}
            onMonthChange={setMonth}
          />
          <Text style={styles.hint}>You can choose up to {formatDay(max)}.</Text>
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[2] },
  label: { ...type.label, color: colors.text },
  field: { flexDirection: "row", alignItems: "center", gap: space[3], minHeight: TOUCH_MIN, paddingHorizontal: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.surface },
  pressed: { backgroundColor: pressedBackground },
  value: { ...type.body, color: colors.text, flex: 1 },
  sheet: { padding: space[4], paddingBottom: space[6], gap: space[3] },
  title: { ...type.heading, color: colors.text },
  hint: { ...type.bodySmall, color: colors.textMuted, textAlign: "center" },
});
