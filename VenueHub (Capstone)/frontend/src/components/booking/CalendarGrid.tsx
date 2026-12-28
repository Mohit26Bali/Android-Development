/**
 * CalendarGrid.tsx: one month as a calendar: weekday heads, the days, and arrows to change month.
 *
 * Layer:   component (it draws and reports; it holds no state of its own)
 * Uses:    Icon, theme, utils/calendar (the month's rows), utils/time (the words for a day)
 * Used by: DateField
 * Why:     days outside the allowed range (before today, or beyond how far ahead the venue takes bookings) are shown greyed and
 *          cannot be tapped, so the calendar never offers a day with no slots. The chosen day is solid petrol, today has a
 *          petrol ring, and each day is spoken as a whole date ("Tue 29 Dec, today, selected") so colour is never the only
 *          signal. Every day is a 48 high target; the arrows stop at the first and last month that has an allowed day.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/components/common/Icon";
import { PressScale } from "@/components/motion/PressScale";
import { colors, pressedBackground, radius, ripple, space, TOUCH_MIN, type } from "@/theme";
import { addMonths, monthKeyOf, monthTitle, monthWeeks } from "@/utils/calendar";
import { formatDay } from "@/utils/time";

const HEADS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface CalendarGridProps {
  /** The month shown, "2026-12". */
  month: string;
  selected: string;
  /** The first and last day that can be chosen. */
  min: string;
  max: string;
  today: string;
  onSelect: (dateKey: string) => void;
  onMonthChange: (month: string) => void;
}

export function CalendarGrid({ month, selected, min, max, today, onSelect, onMonthChange }: CalendarGridProps) {
  const canGoBack = month > monthKeyOf(min);
  const canGoOn = month < monthKeyOf(max);

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" disabled={!canGoBack} onPress={() => onMonthChange(addMonths(month, -1))} android_ripple={ripple} style={({ pressed }) => [styles.arrow, !canGoBack && styles.off, pressed && styles.pressed]}>
          <View style={styles.turned}>
            <Icon name="chevron-right" size={24} color={colors.text} />
          </View>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header" accessibilityLiveRegion="polite">{monthTitle(month)}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" disabled={!canGoOn} onPress={() => onMonthChange(addMonths(month, 1))} android_ripple={ripple} style={({ pressed }) => [styles.arrow, !canGoOn && styles.off, pressed && styles.pressed]}>
          <Icon name="chevron-right" size={24} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {HEADS.map((head) => (
          <Text key={head} style={styles.head}>{head}</Text>
        ))}
      </View>

      {monthWeeks(month).map((week, index) => (
        <View key={index} style={styles.row}>
          {week.map((key, column) => {
            if (key === null) return <View key={column} style={styles.cell} />;
            const allowed = key >= min && key <= max;
            const isSelected = key === selected;
            const isToday = key === today;
            return (
              <PressScale
                key={key}
                scaleTo={0.88}
                feel="select"
                wrapperStyle={styles.cell}
                accessibilityRole="button"
                accessibilityState={{ disabled: !allowed, selected: isSelected }}
                accessibilityLabel={`${formatDay(key)}${isToday ? ", today" : ""}${isSelected ? ", selected" : ""}${allowed ? "" : ", not available"}`}
                disabled={!allowed}
                onPress={() => onSelect(key)}
                android_ripple={ripple}
                style={styles.fillCell}
              >
                {({ pressed }) => (
                  <View style={[styles.day, isToday && styles.today, isSelected && styles.chosen, pressed && !isSelected && styles.pressed]}>
                    <Text style={[styles.number, !allowed && styles.muted, isSelected && styles.onChosen]}>{Number(key.slice(8))}</Text>
                  </View>
                )}
              </PressScale>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[1] },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: space[1] },
  arrow: { width: TOUCH_MIN, height: TOUCH_MIN, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  turned: { transform: [{ rotate: "180deg" }] },
  off: { opacity: 0.3 },
  title: { ...type.heading, color: colors.text },
  row: { flexDirection: "row" },
  head: { flex: 1, textAlign: "center", ...type.caption, color: colors.textMuted, paddingVertical: space[1] },
  fillCell: { height: TOUCH_MIN, alignItems: "center", justifyContent: "center" },
  cell: { flex: 1, height: TOUCH_MIN, alignItems: "center", justifyContent: "center" },
  day: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "transparent" },
  today: { borderColor: colors.primary },
  chosen: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { backgroundColor: pressedBackground },
  number: { ...type.body, color: colors.text },
  muted: { color: colors.textMuted, opacity: 0.4 },
  onChosen: { color: colors.onPrimary },
});
