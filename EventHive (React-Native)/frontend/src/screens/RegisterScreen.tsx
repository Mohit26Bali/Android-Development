import { View } from "react-native";

import { Field } from "../components/common/Field";
import { Form } from "../components/common/Form";
import { Txt } from "../components/common/Txt";
import { ClashNote } from "../components/registration/ClashNote";
import { useEvent } from "../hooks/queries";
import { useRegisterForm } from "../hooks/useRegisterForm";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";
import { when } from "../utils/date";
import { seatsText } from "../utils/words";

export function RegisterScreen({ navigation, route }: ScreenProps<"Register">) {
  const e = useEvent(route.params.event.id).data ?? route.params.event; // seats can go while somebody types
  const f = useRegisterForm(e, (registration) => navigation.replace("Registered", { registration }));
  const full = e.seatsLeft === 0;
  return (
    <Form action={full ? "Join the waiting list" : "Take a seat"} busy={f.busy} problem={f.problem} errors={f.errors} onSubmit={() => f.submit(full)}>
      <View style={{ gap: space.xs }}>
        <Txt variant="number" accessibilityRole="header">{e.title}</Txt>
        <Txt tone="muted">{when(e)}</Txt>
        <Txt tone="muted">{e.venue}</Txt>
        <Txt variant="strong" tone={full ? "ageing" : "text"} accessibilityLiveRegion="polite">{seatsText(e)}</Txt>
      </View>
      <ClashNote event={e} />
      <View style={{ gap: space.l }}>
        <Field label="Your name" value={f.values.participantName} onChangeText={f.change("participantName")} error={f.errors.participantName} maxLength={60} autoCapitalize="words" autoComplete="name" textContentType="name" />
        <Field label="Email or phone" value={f.values.contact} onChangeText={f.change("contact")} error={f.errors.contact} maxLength={120} autoCapitalize="none" autoCorrect={false} autoComplete="email" hint="Only the organiser sees this." />
        <Field label="Note for the organiser (optional)" value={f.values.note} onChangeText={f.change("note")} error={f.errors.note} maxLength={300} multiline />
      </View>
    </Form>
  );
}
