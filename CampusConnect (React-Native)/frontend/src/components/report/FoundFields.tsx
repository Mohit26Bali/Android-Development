import { Image, View } from "react-native";

import type { useReportForm } from "../../hooks/useReportForm";
import { radius, space } from "../../theme/tokens";
import { Button } from "../common/Button";
import { Field } from "../common/Field";
import { Section } from "../common/Section";
import { Txt } from "../common/Txt";
import { PhotoButtons } from "./PhotoButtons";

/** How the desk will recognise the real owner. None of it is on the board, except the question. */
export function FoundFields({ form: f }: { form: ReturnType<typeof useReportForm> }) {
  return (
    <Section title="How do we know the owner?">
      <View style={{ gap: space.l, paddingTop: space.s }}>
        <Field
          label="Something only the owner knows"
          value={f.text.privateDetail}
          onChangeText={f.change("privateDetail")}
          error={f.errors.privateDetail}
          maxLength={300}
          multiline
          hint="A scratch, a sticker, what is inside. Only the desk sees this. Do not write it above."
        />
        <Field label="Question for whoever claims it" value={f.text.question} onChangeText={f.change("question")} error={f.errors.question} maxLength={160} placeholder={f.chosen?.question} hint="Leave it empty to ask the one shown." />
        <View style={{ gap: space.s }}>
          <Txt variant="label">Photo (optional)</Txt>
          {f.photo ? (
            <>
              <Image source={{ uri: f.photo.uri }} style={{ width: "100%", height: 200, borderRadius: radius.card }} resizeMode="cover" accessibilityLabel="Your photo" />
              <Button kind="secondary" icon="close" label="Remove photo" onPress={() => f.setPhoto(null)} />
            </>
          ) : (
            <PhotoButtons onPhoto={f.setPhoto} />
          )}
          <Txt variant="small" tone="muted">Only the desk sees the photo.</Txt>
        </View>
      </View>
    </Section>
  );
}
