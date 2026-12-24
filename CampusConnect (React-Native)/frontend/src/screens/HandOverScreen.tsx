import { useState } from "react";
import { View } from "react-native";

import { Button } from "../components/common/Button";
import { Field } from "../components/common/Field";
import { Screen } from "../components/common/Screen";
import { Txt } from "../components/common/Txt";
import { Panel } from "../components/shape/Panel";
import { Shape } from "../components/shape/Shape";
import { useChange } from "../hooks/useChange";
import type { ScreenProps } from "../navigation/types";
import { ApiError, messageOf } from "../services/ApiError";
import { handOver } from "../services/claims";
import { space, type } from "../theme/tokens";

export function HandOverScreen({ navigation, route }: ScreenProps<"HandOver">) {
  const { claimId, item, claimantName } = route.params;
  const [code, setCode] = useState("");
  const give = useChange(() => handOver(claimId, code));
  const problem = give.error ? ((give.error instanceof ApiError ? give.error.fieldErrors.code : undefined) ?? messageOf(give.error)) : undefined;
  if (give.isSuccess) {
    return (
      <Screen>
        <Panel><Shape category={item.category} state="returned" size={180} drop /></Panel>
        <View style={{ gap: space.s }}>
          <Txt variant="number" accessibilityRole="header">Back with its owner</Txt>
          <Txt>{claimantName} has the {item.itemName.charAt(0).toLowerCase() + item.itemName.slice(1)}. The photo, if there was one, is deleted.</Txt>
        </View>
        <Button label="Done" onPress={() => navigation.popToTop()} />
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={{ gap: space.s }}>
        <Txt variant="number" accessibilityRole="header">{item.itemName}</Txt>
        <Txt>Ask {claimantName} for the six numbers in their app. Give the item only if they fit.</Txt>
      </View>
      <Field
        label="Pickup code"
        value={code}
        onChangeText={(t) => {
          setCode(t.replace(/\D/g, "").slice(0, 6));
          give.reset();
        }}
        error={problem}
        keyboardType="number-pad"
        autoFocus
        style={{ ...type.code, height: 84, textAlign: "center" }}
      />
      <Button label="Hand it over" busy={give.isPending} disabled={code.length < 6} onPress={() => give.mutate(undefined)} />
    </Screen>
  );
}
