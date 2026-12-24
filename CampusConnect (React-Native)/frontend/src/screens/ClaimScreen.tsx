import { View } from "react-native";

import { GuestFields } from "../components/account/GuestFields";
import { ChoiceRow } from "../components/common/ChoiceRow";
import { Field, FieldError } from "../components/common/Field";
import { Form } from "../components/common/Form";
import { Section } from "../components/common/Section";
import { Txt } from "../components/common/Txt";
import { Shape, stateOf } from "../components/shape/Shape";
import { useClaimForm } from "../hooks/useClaimForm";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";
import { whereAndWhen } from "../utils/words";

/** The finder's question is what this screen is about. */
export function ClaimScreen({ navigation, route }: ScreenProps<"Claim">) {
  const { item } = route.params;
  const f = useClaimForm(item, (claimed) => navigation.replace("Claimed", { claimed }));
  return (
    <Form action="Send to the desk" busy={f.busy} problem={f.problem} errors={f.errors} onSubmit={f.submit}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.l }}>
        <Shape category={item.category} state={stateOf(item)} size={64} />
        <View style={{ flex: 1 }}>
          <Txt variant="strong">{item.itemName}</Txt>
          <Txt variant="small" tone="muted">{whereAndWhen(item)}</Txt>
        </View>
      </View>
      <View style={{ gap: space.m }}>
        <Txt variant="number" accessibilityRole="header">{item.question ?? "How can we tell it is yours?"}</Txt>
        <Field label="Your answer" value={f.text.identifyingDetails} onChangeText={f.change("identifyingDetails")} error={f.errors.identifyingDetails} maxLength={500} multiline hint="Only the desk reads this. You can claim a thing once, so say everything you know." />
      </View>
      {f.posts.length > 0 ? (
        <Section title="Is it one of your lost things?">
          <View accessibilityRole="radiogroup">
            {f.posts.map((p) => <ChoiceRow key={p.id} title={p.itemName} detail={whereAndWhen(p)} selected={f.lostReference === p.details!.reference} onPress={() => f.setLost(p.details!.reference)} />)}
            <ChoiceRow title="No, something else" selected={f.lostReference === null} onPress={() => f.setLost(null)} />
          </View>
          <Txt variant="small" tone="muted">That post closes by itself when the desk approves.</Txt>
          {f.errors.lostReference ? <FieldError>{f.errors.lostReference}</FieldError> : null}
        </Section>
      ) : null}
      {f.user ? null : <View style={{ gap: space.l }}><GuestFields name={f.text.claimantName} contact={f.text.contact} nameError={f.errors.claimantName} contactError={f.errors.contact} onName={f.change("claimantName")} onContact={f.change("contact")} /></View>}
    </Form>
  );
}
