/**
 * BlockFormCard.tsx: the form for blocking a period: a day, from which hour to which hour, and why.
 *
 * Layer:   component (it draws and reports; the screen's hook decides what the values mean)
 * Uses:    DateField, Stepper, TextField, Button, StatusBanner, theme, utils/time (the hour as text)
 * Used by: BlockSlotsScreen
 * Why:     hours are picked with plus and minus buttons instead of typed, so nobody can enter a time that does
 *          not exist. The end hour can never be before the start hour (the hook keeps it after). A refusal from the
 *          server (for example "A confirmed booking falls inside this period") appears right above the button.
 */
import { StyleSheet, Text, View } from "react-native";

import { DateField } from "@/components/booking/DateField";
import { Button } from "@/components/common/Button";
import { StatusBanner } from "@/components/common/StatusBanner";
import { Stepper } from "@/components/common/Stepper";
import { TextField } from "@/components/common/TextField";
import { colors, radius, space, type } from "@/theme";
import { formatHour } from "@/utils/time";

interface BlockFormCardProps {
  /** The first and last day the calendar offers. */
  minDate: string;
  maxDate: string;
  date: string;
  onDate: (key: string) => void;
  startHour: number;
  onStartHour: (hour: number) => void;
  endHour: number;
  onEndHour: (hour: number) => void;
  reason: string;
  onReason: (text: string) => void;
  reasonError?: string;
  formError: string | null;
  submitting: boolean;
  onSubmit: () => void;
}

export function BlockFormCard(props: BlockFormCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Block a period</Text>
      <DateField value={props.date} min={props.minDate} max={props.maxDate} onChange={props.onDate} />
      <Stepper label={`From ${formatHour(props.startHour)}`} value={props.startHour} min={0} max={23} onChange={props.onStartHour} />
      <Stepper label={`To ${formatHour(props.endHour)}`} value={props.endHour} min={props.startHour + 1} max={24} onChange={props.onEndHour} />
      <TextField label="Reason" value={props.reason} onChangeText={props.onReason} error={props.reasonError} maxLength={200} />
      {props.formError ? <StatusBanner tone="danger" message={props.formError} /> : null}
      <Button label="Block this period" onPress={props.onSubmit} loading={props.submitting} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space[4], padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  title: { ...type.subtitle, color: colors.text },
});
