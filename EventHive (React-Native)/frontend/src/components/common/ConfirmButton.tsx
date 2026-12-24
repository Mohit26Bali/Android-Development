import { useState } from "react";
import { View } from "react-native";

import { space } from "../../theme/tokens";
import { Button } from "./Button";
import { FieldError } from "./Field";
import type { IconName } from "./Icon";
import { Txt } from "./Txt";

interface Props {
  label: string;
  icon: IconName;
  /** What will happen, before it happens. */
  question: string;
  yes: string;
  no: string;
  busy: boolean;
  problem?: string;
  onConfirm: () => void;
}

/** For what cannot be undone: the first press only asks. */
export function ConfirmButton({ label, icon, question, yes, no, busy, problem, onConfirm }: Props) {
  const [asking, setAsking] = useState(false);
  return (
    <View style={{ gap: space.s }}>
      {asking ? (
        <>
          <Txt variant="strong" accessibilityLiveRegion="polite">{question}</Txt>
          <Button label={yes} busy={busy} onPress={onConfirm} />
          <Button kind="secondary" label={no} disabled={busy} onPress={() => setAsking(false)} />
        </>
      ) : (
        <Button kind="secondary" icon={icon} label={label} onPress={() => setAsking(true)} />
      )}
      {problem ? <FieldError>{problem}</FieldError> : null}
    </View>
  );
}
