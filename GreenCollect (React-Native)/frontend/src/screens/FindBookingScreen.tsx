import { useState } from "react";

import { Button } from "../components/common/Button";
import { Field } from "../components/common/Field";
import { Screen } from "../components/common/Screen";
import { useChange } from "../hooks/useChange";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { getByReference } from "../services/pickups";
import { useGuest } from "../state/guestStore";

/** Brings a guest's booking to another phone. */
export function FindBookingScreen({ navigation }: ScreenProps<"FindBooking">) {
  const remember = useGuest((s) => s.remember);
  const [text, setText] = useState("");
  const find = useChange(getByReference, ({ request }) => {
    const reference = request.details!.reference;
    remember(reference);
    navigation.replace("PickupDetails", { id: request.id, reference });
  });
  return (
    <Screen>
      <Field
        label="Reference"
        value={text}
        onChangeText={(t) => {
          setText(t);
          find.reset();
        }}
        placeholder="GC-7K2P9XQM"
        hint="You got it when you booked."
        error={find.error ? messageOf(find.error) : undefined}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={20}
      />
      <Button label="Find it" busy={find.isPending} disabled={!text.trim()} onPress={() => find.mutate(text.trim())} />
    </Screen>
  );
}
