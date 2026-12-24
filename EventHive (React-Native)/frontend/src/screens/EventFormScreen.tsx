import { View } from "react-native";

import { Chip } from "../components/common/Chip";
import { Field, FieldError } from "../components/common/Field";
import { Form } from "../components/common/Form";
import { Txt } from "../components/common/Txt";
import { DayStrip } from "../components/hosting/DayStrip";
import { useEventForm } from "../hooks/useEventForm";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";
import { CATEGORIES, CATEGORY_CODES } from "../utils/words";

const wrap = { flexDirection: "row", flexWrap: "wrap", gap: space.s } as const;
const lengthText = (h: number) => (h === 1 ? "1 hour" : `${Number(h.toFixed(1))} hours`);

export function EventFormScreen({ navigation, route }: ScreenProps<"EventForm">) {
  const event = route.params?.event;
  const f = useEventForm(event, (saved) => (event ? navigation.goBack() : navigation.replace("EventDetails", { id: saved.id })));
  return (
    <Form action={event ? "Save changes" : "Publish event"} busy={f.busy} problem={f.problem} errors={f.errors} onSubmit={f.submit}>
      {event && event.seatsTaken > 0 ? <Txt tone="muted">If you change the time or place, everybody with a seat sees that in their list.</Txt> : null}
      <Field label="Title" value={f.text.title} onChangeText={f.change("title")} error={f.errors.title} maxLength={100} autoCapitalize="sentences" />
      <View style={{ gap: space.s }}>
        <Txt variant="label">Category</Txt>
        <View style={wrap} accessibilityRole="radiogroup">
          {CATEGORY_CODES.map((code) => <Chip key={code} label={CATEGORIES[code].label} selected={f.category === code} onPress={() => f.pickCategory(code)} />)}
        </View>
        {f.errors.category ? <FieldError>{f.errors.category}</FieldError> : null}
      </View>
      <Field label="Venue" value={f.text.venue} onChangeText={f.change("venue")} error={f.errors.venue} maxLength={120} autoCapitalize="words" />
      <View style={{ gap: space.s }}>
        <Txt variant="label">Day</Txt>
        <DayStrip value={f.day} onPick={f.pickDay} />
      </View>
      <Field label="Starts at" value={f.text.time} onChangeText={f.change("time")} error={f.errors.startTime} maxLength={5} keyboardType="numbers-and-punctuation" hint="24 hours, for example 18:30" />
      <View style={{ gap: space.s }}>
        <Txt variant="label">How long</Txt>
        <View style={wrap} accessibilityRole="radiogroup">
          {f.lengths.map((h) => <Chip key={h} label={lengthText(h)} selected={f.length === h} onPress={() => f.pickLength(h)} />)}
        </View>
        {f.errors.endTime ? <FieldError>{f.errors.endTime}</FieldError> : null}
      </View>
      <Field label="Seats" value={f.text.capacity} onChangeText={f.change("capacity")} error={f.errors.capacity} maxLength={4} keyboardType="number-pad" hint={event && event.waiting > 0 ? `More seats go to the ${event.waiting} waiting at once.` : undefined} />
      <Field label="Description (optional)" value={f.text.description} onChangeText={f.change("description")} error={f.errors.description} maxLength={2000} multiline />
    </Form>
  );
}
