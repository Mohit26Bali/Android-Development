import { useState } from "react";

import { Button } from "../components/common/Button";
import { Field } from "../components/common/Field";
import { Screen } from "../components/common/Screen";
import { useChange } from "../hooks/useChange";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { getClaimByReference } from "../services/claims";
import { getItemByReference } from "../services/items";
import { useGuest } from "../state/guestStore";

async function find(text: string) {
  if (/^cl/i.test(text)) return { kind: "claims", reference: (await getClaimByReference(text)).reference! } as const;
  return { kind: "items", reference: (await getItemByReference(text)).item.details!.reference! } as const;
}

/** Brings a guest's post or claim to another phone. */
export function FindReferenceScreen({ navigation }: ScreenProps<"FindReference">) {
  const remember = useGuest((s) => s.remember);
  const [text, setText] = useState("");
  const search = useChange(find, ({ kind, reference }) => {
    remember(kind, reference);
    navigation.goBack(); // to Mine, where it now is
  });
  return (
    <Screen>
      <Field
        label="Reference"
        value={text}
        onChangeText={(t) => {
          setText(t);
          search.reset();
        }}
        placeholder="LF-7K2P9XQM"
        hint="It starts with LF for a post, or CL for a claim."
        error={search.error ? messageOf(search.error) : undefined}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={20}
      />
      <Button label="Find it" busy={search.isPending} disabled={!text.trim()} onPress={() => search.mutate(text.trim())} />
    </Screen>
  );
}
